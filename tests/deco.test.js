/* 灯台 MapleLantern — 布景核心单元测试（不依赖 DOM / 游戏宿主） */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const D = require("../src/deco-core.js");

function vars(extra) {
  return Object.assign({
    location: "town",
    decoImageZ: {},
    decoPresets: {}
  }, extra || {});
}

test("九层定义：4 背景 + 5 前景，Z 基准与变量名固定", () => {
  assert.equal(D.LAYERS.length, 9);
  assert.deepEqual(D.LAYERS.map(l => l.id), [
    "background1", "background2", "background3", "background4",
    "foreground1", "foreground2", "foreground3", "foreground4", "foreground5"
  ]);
  assert.deepEqual(D.LAYERS.map(l => l.zKey), [
    "deco_bg1", "deco_bg2", "deco_bg3", "deco_bg4",
    "deco_fg1", "deco_fg2", "deco_fg3", "deco_fg4", "deco_fg5"
  ]);
  assert.deepEqual(D.LAYERS.map(l => l.baseZ), [-30, -25, -20, -15, 300, 305, 310, 315, 320]);
  assert.equal(D.LAYERS[0].varKey, "background_image1");
  assert.equal(D.LAYERS[8].varKey, "foreground_image5");
});

test("变量归一：undefined / null / 空串 / none 都视为无图", () => {
  for (const value of [undefined, null, "", "none", " none ", "NONE"]) {
    assert.equal(D.normalizeName(value), "none");
  }
  assert.equal(D.normalizeName("beach.png"), "beach");
  assert.equal(D.normalizeName("  beach  "), "beach");
  assert.equal(D.normalizeName("../evil"), "none");
  assert.equal(D.normalizeName("a/b"), "none");
  assert.equal(D.normalizeName("Underground"), "underground", "原版大写地点名要能落到图库小写名");
  assert.equal(D.normalizeName("cliff-dock"), "cliff_dock", "连字符地点名转图库下划线名");
  assert.equal(D.normalizeName("lake-rock"), "lake_rock");
  assert.equal(D.normalizeName("mer-pier"), "mer_pier");
  assert.equal(D.normalizeName("coastal-path"), "coastpath", "原版旧图名别名");
  assert.equal(D.normalizeName("kylar-manor-grounds"), "kylarmanor_grounds");
  assert.equal(D.normalizeName("tent-world"), "tentworld");
  assert.equal(D.normalizeName("town-hall"), "townhall");
});

test("图片路径：背景走 background1，前景走 foreground1，override 按类型归一", () => {
  const v = vars({ background_image1: "beach" });
  assert.equal(D.imagePath(D.LAYERS[0], v), "img/decorations/ml/background1/beach.png");
  assert.equal(D.imagePath(D.LAYERS[1], v), "img/decorations/ml/background1/none.png");
  v.foreground_image1 = "beach";
  assert.equal(D.imagePath(D.LAYERS[4], v), "img/decorations/ml/foreground1/beach.png");
  v.foreground_image2 = "home";
  assert.equal(D.imagePath(D.LAYERS[5], v), "img/decorations/ml/foreground1/home.png");
  v.decoImagePath = { foreground1: "img/decorations/background1/beach.png" };
  assert.equal(D.imagePath(D.LAYERS[4], v), "img/decorations/ml/foreground1/beach.png");
  v.decoImagePath.foreground1 = "img/decorations/foreground1/hero.png";
  assert.equal(D.imagePath(D.LAYERS[4], v), "img/decorations/ml/foreground1/hero.png");
  v.decoImagePath.foreground1 = "../bad.png";
  assert.equal(D.imagePath(D.LAYERS[4], v), "img/decorations/ml/foreground1/beach.png");
  v.decoImagePath = { background1: "img/decorations/ml/foreground1/home.png" };
  assert.equal(D.imagePath(D.LAYERS[0], v), "img/decorations/ml/background1/beach.png");
});

test("显示开关：未声明为显示，显式 false 才隐藏", () => {
  assert.equal(D.layerVisible(D.LAYERS[0], vars()), true);
  assert.equal(D.layerVisible(D.LAYERS[0], vars({ show_background1: true })), true);
  assert.equal(D.layerVisible(D.LAYERS[0], vars({ show_background1: false })), false);
});

test("Z 偏移：基准 + decoImageZ，非数值按 0，范围夹紧", () => {
  assert.equal(D.layerZ(D.LAYERS[0], vars()), -30);
  assert.equal(D.layerZ(D.LAYERS[0], vars({ decoImageZ: { deco_bg1: 12 } })), -18);
  assert.equal(D.layerZ(D.LAYERS[0], vars({ decoImageZ: { deco_bg1: "12" } })), -18);
  assert.equal(D.layerZ(D.LAYERS[0], vars({ decoImageZ: { deco_bg1: 999 } })), 20);
  assert.equal(D.layerZ(D.LAYERS[0], vars({ decoImageZ: { deco_bg1: -999 } })), -80);
});

test("地点链：视觉地点、基础地点、location 别名、父级逐层回退", () => {
  const setup = {
    Locations: { get: () => "tower" },
    locations: {
      world: { parent: undefined, outside: 1 },
      castle: { parent: "world", location: "tower", outside: 1 },
      tower: { parent: "castle", outside: 1 },
      town: { parent: "world", outside: 1 },
      beach: { parent: "town", outside: 1 },
      changingroom: { parent: "beach", outside: 0 }
    }
  };
  const info = D.locationInfo(vars({ location: "changingroom" }), setup);
  assert.equal(info.visual, "tower");
  assert.ok(info.chain.includes("tower"));
  assert.ok(info.chain.includes("changingroom"));
  assert.ok(info.chain.includes("beach"));
  assert.ok(info.chain.includes("town"));
  assert.equal(info.outside, false);

  const castleInfo = D.locationInfo(vars({ location: "castle" }), setup);
  assert.ok(castleInfo.chain.includes("castle"));
  assert.ok(castleInfo.chain.includes("tower"));
});

test("自动地点：严格白名单；当前地点有图优先，否则父级；castle 走 tower", () => {
  const setup = {
    Locations: { get: () => "tower" },
    locations: {
      world: { parent: undefined, outside: 1 },
      castle: { parent: "world", location: "tower", outside: 1 },
      tower: { parent: "castle", outside: 1 },
      town: { parent: "world", outside: 1 },
      beach: { parent: "town", outside: 1 },
      changingroom: { parent: "beach", outside: 0 }
    }
  };
  const catalog = ["castle", "tower", "town", "beach"];
  const castleInfo = D.locationInfo(vars({ location: "castle" }), setup);
  const roomInfo = D.locationInfo(vars({ location: "changingroom" }), setup);
  assert.equal(D.pickAutoLocation(castleInfo, catalog, ["castle", "tower", "town", "beach"]), "tower");
  assert.equal(D.pickAutoLocation(roomInfo, ["town", "beach"], ["beach", "town", "changingroom"]), "beach");
  assert.equal(D.pickAutoLocation(roomInfo, ["town"], ["town", "changingroom"]), "town");
  assert.equal(D.pickAutoLocation(roomInfo, [], ["town", "changingroom"]), "none");
  /* 白名单为空 = 不自动切换；不在名单里的地点即使图库有图也不匹配。 */
  assert.equal(D.pickAutoLocation(castleInfo, catalog, [], []), "none");
  assert.equal(D.pickAutoLocation(roomInfo, catalog, ["beach"], []), "beach");
  assert.equal(D.pickAutoLocation(roomInfo, catalog, ["town"], []), "town");
  assert.equal(D.pickAutoLocation(roomInfo, ["changingroom"], ["changingroom"], []), "changingroom");
  assert.equal(D.pickAutoLocation(roomInfo, catalog, ["beach"], ["beach"]), "none");
});

test("自动地点：get() 回退 home 时先匹配具体地点，home 只作链尾兜底", () => {
  const setup = {
    Locations: { get: () => "home" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 },
      home: { parent: "town", outside: 0 },
      landfill: { parent: "town", outside: 1 },
      cliff: { parent: "town", location: "cliff-dock", outside: 1 }
    }
  };
  const catalog = ["home", "town", "landfill", "cliff_dock"];
  const info = D.locationInfo(vars({ location: "landfill" }), setup);
  assert.equal(info.visual, "home");
  assert.equal(info.base, "landfill");
  assert.equal(info.chain[0], "landfill", "具体地点必须排在 home 之前");
  assert.equal(info.chain[info.chain.length - 1], "home", "home 只作最后兜底");
  assert.equal(D.pickAutoLocation(info, catalog, catalog, []), "landfill");
  assert.equal(D.pickAutoLocation(info, catalog, ["home", "town"], []), "town");

  const auto = vars({ location: "landfill", decoAutoBgEnabled: true });
  assert.equal(D.ensureAutoLocation(auto, setup, catalog), "landfill", "自动收录不得先收 home");
  assert.deepEqual(Array.from(auto.decoAutoBgLocations), ["landfill"]);

  const fg = vars({ location: "landfill", decoAutoFgEnabled: true, decoAutoBgLocations: ["home", "town", "landfill"] });
  assert.equal(D.applyAutoForeground(fg, setup, catalog), "landfill", "自动前景与背景共用同一条地点链");
  assert.equal(fg.foreground_image1, "landfill");

  const aliasInfo = D.locationInfo(vars({ location: "cliff" }), setup);
  assert.equal(D.pickAutoLocation(aliasInfo, catalog, catalog, []), "cliff_dock", "location 别名连字符归一到图库下划线");
});

test("自动地点：停用名单只作为白名单内的额外排除，不再自动写回名单", () => {
  const setup = {
    Locations: { get: () => "home" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 },
      home: { parent: "town", outside: 0 }
    }
  };
  const catalog = ["town", "home"];
  const info = D.locationInfo(vars({ location: "home" }), setup);
  assert.equal(D.pickAutoLocation(info, catalog, ["home"], []), "home");
  assert.equal(D.pickAutoLocation(info, catalog, ["home", "town"], ["home"]), "town");
  assert.equal(D.pickAutoLocation(info, catalog, ["home", "town"], ["home", "town"]), "none");
  assert.equal(D.pickAutoLocation(info, catalog, [], []), "none");

  const v = vars({ location: "home", decoAutoBgEnabled: true, decoAutoBgLocations: ["home", "town"], decoAutoBgDisabled: ["home"] });
  assert.equal(D.applyAutoBackground(v, setup, catalog), "home", "旧档隐藏停用名单不得继续拦截已加入白名单的地点");
  assert.equal(v.background_image1, "home");
  assert.equal(v.decoAutoBgSource, "home");
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["home", "town"], "匹配结果不得反写白名单");
});

test("街道总线：town+outside 时 $bus 插到图链首位，室内/无 bus 不插", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 }
    }
  };
  const street = D.locationInfo(vars({ location: "town", outside: 1, bus: "domus" }), setup);
  assert.equal(street.chain[0], "domus", "宅邸街应排在 town 之前");
  assert.ok(street.chain.includes("town"), "town 保留为回退");
  assert.equal(street.outside, true);

  const indoor = D.locationInfo(vars({ location: "town", outside: 0, bus: "bus" }), setup);
  assert.equal(indoor.chain[0], "town", "室内（车站）不得插入 $bus");
  assert.ok(!indoor.chain.includes("bus"));

  const noBus = D.locationInfo(vars({ location: "town", outside: 1 }), setup);
  assert.equal(noBus.chain[0], "town", "无 $bus 时链不变");

  const sameAsBase = D.locationInfo(vars({ location: "town", outside: 1, bus: "town" }), setup);
  assert.equal(sameAsBase.chain[0], "town", "$bus 与地点同名不重复插入");
});

test("街道档位：commercial/industrial/residential 映射到 com_alley/ind_alley/res_alley，alley/industrial 场景同样命中", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 },
      alley: { parent: "town", outside: 1 },
      industrial: { parent: "town", outside: 1 }
    }
  };
  const com = D.locationInfo(vars({ location: "town", outside: 1, bus: "commercial" }), setup);
  assert.equal(com.chain[0], "com_alley", "商业街档位必须映射到 com_alley（图库无 commercial 键）");

  const alleyCom = D.locationInfo(vars({ location: "alley", outside: 1, bus: "commercial" }), setup);
  assert.equal(alleyCom.chain[0], "com_alley", "alley 场景 + 商业档位应接商业暗巷图");

  const alleyInd = D.locationInfo(vars({ location: "alley", outside: 1, bus: "industrial" }), setup);
  assert.equal(alleyInd.chain[0], "ind_alley", "alley 场景 + 工业档位应接工业暗巷图");

  const alleyRes = D.locationInfo(vars({ location: "alley", outside: 1, bus: "residential" }), setup);
  assert.equal(alleyRes.chain[0], "res_alley", "alley 场景 + 住宅档位应接住宅暗巷图");

  const ind = D.locationInfo(vars({ location: "industrial", outside: 1, bus: "industrial" }), setup);
  assert.equal(ind.chain[0], "ind_alley", "industrial 场景应接工业暗巷图");

  const indoor = D.locationInfo(vars({ location: "alley", outside: 0, bus: "commercial" }), setup);
  assert.notEqual(indoor.chain[0], "com_alley", "室内不得插街区图");
});

test("CATALOG 121 项：含街道总线、室内借用页、hotel、0.5.13.8 新场景与 Thug 两组", () => {
  assert.equal(D.CATALOG.length, 121, "121 项（原 106 + 0.5.13.8 的 13 个新场景 + Thug 2 组）");
  const streets = ["barb", "cliff", "connudatus", "danube", "domus", "elk", "farmroad1",
    "harvest", "high", "mer", "nightingale", "oxford", "starfish", "wolf"];
  for (const key of streets) {
    assert.ok(D.CATALOG.indexOf(key) >= 0, "缺少街道图键 " + key);
  }
  for (const key of ["bus_station", "soup_kitchen", "police_back_office"]) {
    assert.ok(D.CATALOG.indexOf(key) >= 0, "缺少室内借用页图键 " + key);
  }
  for (const key of ["mine_gate", "mine_tunnel", "mine_quarters", "mine_pit", "mine_maze",
    "mine_holding", "scriptorium", "library_forbidden", "park_pumpkin", "kylar_tape_room",
    "helicopter", "museum_breeding", "bus_ride", "thug_street", "thug_van"]) {
    assert.ok(D.CATALOG.indexOf(key) >= 0, "缺少 0.5.13.8 新场景图键 " + key);
  }
});

test("室内借用页：passage 命中时映射键插到链首，无关 passage 不插", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 0 },
      temple: { parent: "town", outside: 0 },
      police_station: { parent: "town", outside: 0 }
    }
  };
  const station = D.locationInfo(vars({ location: "town", outside: 0 }), setup, "Bus Station");
  assert.equal(station.chain[0], "bus_station", "车站 passage 应命中 bus_station");
  assert.ok(station.chain.includes("town"), "town 保留为回退");

  const soup = D.locationInfo(vars({ location: "temple", outside: 0 }), setup, "Soup Kitchen");
  assert.equal(soup.chain[0], "soup_kitchen", "施粥所 passage 应命中 soup_kitchen");
  assert.ok(soup.chain.includes("temple"), "temple 保留为回退");

  const closed = D.locationInfo(vars({ location: "temple", outside: 0 }), setup, "Soup Kitchen Closed");
  assert.equal(closed.chain[0], "soup_kitchen", "施粥所打烊页同一场景");

  const office = D.locationInfo(vars({ location: "police_station", outside: 0 }), setup, "Police Back Office");
  assert.equal(office.chain[0], "police_back_office", "办公室 passage 应命中 police_back_office");
  assert.ok(office.chain.includes("police_station"), "police_station 保留为回退");

  const other = D.locationInfo(vars({ location: "town", outside: 0 }), setup, "Police Station");
  assert.equal(other.chain[0], "town", "无关 passage 不插");
  assert.ok(!other.chain.includes("bus_station"));

  const noPassage = D.locationInfo(vars({ location: "town", outside: 0 }), setup);
  assert.equal(noPassage.chain[0], "town", "无 passage 时行为与现状一致");
});

test("室内借用页自动匹配：passage 键优先，白名单没有时回退共用图", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: { world: { parent: undefined, outside: 1 }, town: { parent: "world", outside: 0 } }
  };
  const info = D.locationInfo(vars({ location: "town", outside: 0 }), setup, "Bus Station");
  assert.equal(D.pickAutoLocation(info, D.CATALOG, ["town", "bus_station"], []), "bus_station");
  assert.equal(D.pickAutoLocation(info, D.CATALOG, ["town"], []), "town");
  assert.equal(D.pickAutoLocation(info, D.CATALOG, [], []), "none");
});

test("0.5.13.8 新场景：passage 前缀命中，且不误伤同前缀的旧场景", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 0 },
      mines: { parent: "world", outside: 0 },
      temple: { parent: "town", outside: 0 },
      school: { parent: "town", outside: 0 },
      park: { parent: "town", outside: 1 },
      kylar_manor: { parent: "town", outside: 0 },
      museum: { parent: "town", outside: 0 }
    }
  };
  const cases = [
    ["Mine Intro", "mines", "mine_gate"],
    ["Mine Return", "mines", "mine_gate"],
    ["Mine Revolt Gate", "mines", "mine_gate"],
    ["Mine", "mines", "mine_tunnel"],
    ["Mine Job Mining", "mines", "mine_tunnel"],
    ["Mine Explore", "mines", "mine_tunnel"],
    ["Mine Job Cleaning", "mines", "mine_quarters"],
    ["Mine Birth 2", "mines", "mine_quarters"],
    ["Mine Night", "mines", "mine_holding"],
    ["Mine Rest", "mines", "mine_holding"],
    ["Mine Punishment Pit Slimes", "mines", "mine_pit"],
    ["Mine Escape Maze", "mines", "mine_maze"],
    ["Mine Escape Victory", "mines", "mine_maze"],
    ["Temple Scriptorium Altar 3", "temple", "scriptorium"],
    ["Temple Calligraphy Threaten", "temple", "scriptorium"],
    ["Library Altar Forbidden 2", "school", "library_forbidden"],
    ["Park Pumpkin Competition Kylar", "park", "park_pumpkin"],
    ["Manor Tape 4", "kylar_manor", "kylar_tape_room"],
    ["Avery Helicopter Gossip", "town", "helicopter"],
    ["Museum Breeding Ward Joke", "museum", "museum_breeding"],
    ["Bus Chikan Start", "town", "bus_ride"],
    ["Bus Seat Rape", "town", "bus_ride"],
    ["Bus", "town", "bus_ride"]
  ];
  for (const [passage, location, key] of cases) {
    const info = D.locationInfo(vars({ location, outside: 0 }), setup, passage);
    assert.equal(info.chain[0], key, passage + " 应命中 " + key);
  }

  const station = D.locationInfo(vars({ location: "town", outside: 0 }), setup, "Bus Station Livestock");
  assert.equal(station.chain[0], "bus_station", "Bus Station* 不能被 Bus 前缀抢到 bus_ride");
  const stop = D.locationInfo(vars({ location: "town", outside: 1 }), setup, "Bus Stop Alley Molest");
  assert.equal(stop.chain[0], "town", "公交站外的小巷仍走城镇街图");
  const bush = D.locationInfo(vars({ location: "town", outside: 1 }), setup, "Bush Strip");
  assert.notEqual(bush.chain[0], "bus_ride", "Bush 不能被 bus 前缀误伤");
});

test("0.5.13.8 Thug：街景 / 面包车 / 孤儿院三路映射", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 },
      orphanage: { parent: "town", outside: 0 },
      mines: { parent: "world", outside: 0 }
    }
  };
  const cases = [
    ["Thug Ambush Comply", "thug_van"],
    ["Thug Trap Car Run", "thug_van"],
    ["Thug Hound Transfer", "thug_van"],
    ["Thug Rent Intro 3", "thug_van"],
    ["Thug Patrol Walk", "thug_street"],
    ["Thug Exhibition Alley", "thug_street"],
    ["Thug Stalk Home", "thug_street"],
    ["Thug Rent Intro 2", "thug_street"],
    ["Thug Rent", "orphanage"],
    ["Nightmare Mine", "mine_pit"],
    ["Bus Thug", "bus_ride"]
  ];
  for (const [passage, key] of cases) {
    const info = D.locationInfo(vars({ location: "town", outside: 1 }), setup, passage);
    assert.equal(info.chain[0], key, passage + " 应命中 " + key);
  }
});

test("街道自动匹配：bus 图优先，白名单没有时回退 town", () => {
  const setup = {
    Locations: { get: () => "town" },
    locations: {
      world: { parent: undefined, outside: 1 },
      town: { parent: "world", outside: 1 }
    }
  };
  const info = D.locationInfo(vars({ location: "town", outside: 1, bus: "wolf" }), setup);
  assert.equal(D.pickAutoLocation(info, D.CATALOG, ["town", "wolf"], []), "wolf");
  assert.equal(D.pickAutoLocation(info, D.CATALOG, ["town"], []), "town");
  assert.equal(D.pickAutoLocation(info, D.CATALOG, [], []), "none");
});

/* 2026-11-25 取证：原版大量地点由 `<<location "x">>` 宏或 setup.Locations.get() 的
   visual 函数给出（不是 `<<set $location to "x">>` 字面量），父级还会回退到父地点。
   这一组用例锁住「同键名 / visual 派生 / 父链继承」三条路径都能命中图库，
   防止覆盖清单再把它们误判成缺口。 */
test("派生地点：同名、visual 派生与父链继承都命中图库", () => {
  const TABLE = {
    world: { parent: undefined },
    town: { parent: "world", outside: 1 },
    forest: { parent: "world" },
    sea: { parent: "world", outside: 1 },
    flats: { parent: "town", outside: 0 },
    starfish: { parent: "sea", outside: 0 },
    lake: { parent: "forest" },
    cliff: { parent: "town", outside: 1 },
    churchyard: { parent: "forest", outside: 1 },
    sepulchre: { parent: "churchyard", outside: 0 },
    danube: { parent: "town", outside: 1 },
    kylarmanor: { parent: "danube", outside: 0 },
    kylarmanor_outside: { parent: "kylarmanor", outside: 1 },
    kylarmanor_grounds: { parent: "kylarmanor_outside", outside: 1 },
    canal: { parent: "town", outside: 1 },
    mines: { parent: "flats", outside: 0 },
    pound: { parent: "starfish", outside: 0 },
    lake_office: { parent: "lake", outside: 0 },
    townhall: { parent: "cliff", outside: 0 },
    coastpath: { parent: "sea", outside: 1 },
    cafe: { parent: "town", outside: 0 },
    farm: { parent: "world" },
    alex_farm: { parent: "world" },
    home: { parent: "world", outside: 0 },
    beach: { parent: "town", outside: 1 },
    backyard: { parent: "home", outside: 1 },
    changingroom: { parent: "beach", outside: 0 },
    farmroad3: { parent: "forest", outside: 1 }
  };
  const cases = [
    { loc: "canal", visual: "canal", expect: "canal" },
    { loc: "churchyard", visual: "churchyard", expect: "churchyard" },
    { loc: "sepulchre", visual: "sepulchre", outside: 0, expect: "sepulchre" },
    { loc: "mines", visual: "mines", outside: 0, expect: "mines" },
    { loc: "pound", visual: "pound", outside: 0, expect: "pound" },
    { loc: "lake_office", visual: "lake_office", outside: 0, expect: "lake_office" },
    { loc: "townhall", visual: "townhall", outside: 0, expect: "townhall" },
    { loc: "coastpath", visual: "coastpath", expect: "coastpath" },
    { loc: "kylarmanor_grounds", visual: "kylarmanor_grounds", expect: "kylarmanor_grounds" },
    { loc: "cafe", visual: "cafe_construction", outside: 0, expect: "cafe_construction" },
    { loc: "cafe", visual: "cafe_renovated", outside: 0, expect: "cafe_renovated" },
    { loc: "farm", visual: "underground_farm", expect: "underground_farm" },
    { loc: "coastpath", visual: "cliff-dock", expect: "cliff_dock" },
    { loc: "backyard", visual: "home", expect: "home" },
    { loc: "changingroom", visual: "home", outside: 0, expect: "beach" },
    { loc: "farmroad3", visual: "home", expect: "forest" }
  ];
  for (const c of cases) {
    const setup = { Locations: { get: () => c.visual }, locations: TABLE };
    const outside = c.outside === undefined ? 1 : c.outside;
    const info = D.locationInfo(vars({ location: c.loc, outside: outside }), setup);
    assert.equal(D.pickAutoLocation(info, D.CATALOG, D.CATALOG, []), c.expect, c.loc + " → " + c.expect);
  }
});

test("舞蹈场：passage 名精确命中 underground_dance", () => {
  const setup = {
    Locations: { get: () => "underground" },
    locations: { world: { parent: undefined }, underground: { parent: "world", outside: 0 } }
  };
  for (const passage of ["Underground Dance", "Underground Dance Intro"]) {
    const info = D.locationInfo(vars({ location: "underground", outside: 0 }), setup, passage);
    assert.equal(D.pickAutoLocation(info, D.CATALOG, D.CATALOG, []), "underground_dance", passage);
  }
  const other = D.locationInfo(vars({ location: "underground", outside: 0 }), setup, "Underground");
  assert.equal(D.pickAutoLocation(other, D.CATALOG, D.CATALOG, []), "underground");
});

test("最近使用：去重、置顶、上限 8、none 不入表", () => {
  const v = vars();
  assert.deepEqual(Array.from(D.decoRecent(v)), []);
  D.decoRemember(v, "town");
  D.decoRemember(v, "home");
  D.decoRemember(v, "town");
  assert.deepEqual(Array.from(D.decoRecent(v)), ["town", "home"]);
  D.decoRemember(v, "none");
  assert.deepEqual(Array.from(D.decoRecent(v)), ["town", "home"]);
  for (let i = 0; i < 12; i++) D.decoRemember(v, "k" + i);
  assert.equal(D.decoRecent(v).length, 8);
  assert.equal(D.decoRecent(v)[0], "k11");
  /* 交互式旧值（带大写/连字符）读回时归一 */
  const dirty = vars({ decoRecent: ["Town", "high-street", "", "none"] });
  assert.deepEqual(Array.from(D.decoRecent(dirty)), ["town", "high_street"]);
});

test("配置导出/导入：往返恢复九层、Z、路径、自动名单与预设", () => {
  const v = vars({
    background_image1: "town",
    foreground_image1: "home",
    decoImageZ: { deco_bg1: 7, deco_fg1: -3 },
    decoImagePath: { background1: "custom/town.png" },
    decoAutoBgEnabled: true,
    decoAutoBgLocations: ["town", "home", "not-a-place"],
    decoPresets: { 1: { name: "夜景", background1: "high", savedAt: 1 } }
  });
  const dump = D.exportDeco(v);
  assert.equal(dump.maplelanternDeco, 1);
  assert.equal(dump.layers.background_image1, "town");
  assert.equal(dump.shows.show_background1, true);
  assert.equal(dump.imageZ.deco_bg1, 7);
  assert.equal(dump.imagePath.background1, "custom/town.png");
  assert.deepEqual(Array.from(dump.auto.bgList), ["town", "home"]);
  assert.equal(dump.presets["1"].name, "夜景");

  const fresh = vars();
  const res = D.importDeco(fresh, dump);
  assert.equal(res.ok, true);
  assert.equal(fresh.background_image1, "town");
  assert.equal(fresh.foreground_image1, "home");
  assert.equal(fresh.decoImageZ.deco_bg1, 7);
  assert.equal(fresh.decoImagePath.background1, "custom/town.png");
  assert.equal(fresh.decoAutoBgEnabled, true);
  assert.deepEqual(Array.from(fresh.decoAutoBgLocations), ["town", "home"]);
  assert.equal(fresh.decoPresets["1"].name, "夜景");
  assert.equal(fresh.decoPresets["1"].background1, "high");

  /* 导出再导入一次应完全等价（幂等） */
  const again = D.importDeco(vars(), D.exportDeco(fresh));
  assert.equal(again.ok, true);
});

test("配置导入：格式错整体拒收；越界 Z 夹紧；非法路径/槽位丢弃", () => {
  assert.equal(D.importDeco(vars(), null).ok, false);
  assert.equal(D.importDeco(vars(), { layers: {} }).ok, false, "缺 maplelanternDeco 标记");
  assert.equal(D.importDeco(vars(), { maplelanternDeco: 2 }).ok, false, "版本标记不符");

  const v = vars();
  const res = D.importDeco(v, {
    maplelanternDeco: 1,
    layers: { background_image1: "../../etc/passwd", foreground_image1: "Town" },
    imageZ: { deco_bg1: 999, deco_fg1: -999, "__proto__": 5 },
    imagePath: { background1: "ok.png", foreground1: "../bad.png", "bad key!": "x.png" },
    presets: { 0: { name: "零槽" }, 100: { name: "百槽" }, 2: { name: "可用" } }
  });
  assert.equal(res.ok, true);
  assert.equal(v.background_image1, "none", "含路径分隔符/.. 的图名归一为 none（allowlist 之外一律拒绝）");
  assert.equal(v.foreground_image1, "town", "大小写归一");
  assert.equal(v.decoImageZ.deco_bg1, 50, "Z 上界夹紧");
  assert.equal(v.decoImageZ.deco_fg1, -50, "Z 下界夹紧");
  assert.equal(Object.prototype.hasOwnProperty.call(v.decoImageZ, "__proto__"), false, "原型键丢弃");
  assert.equal(v.decoImagePath.background1, "ok.png");
  assert.equal(Object.prototype.hasOwnProperty.call(v.decoImagePath, "foreground1"), false, "含 .. 的路径丢弃");
  assert.equal(Object.keys(v.decoImagePath).length, 1);
  assert.deepEqual(Object.keys(v.decoPresets), ["2"], "只有槽 2 被接收");
  assert.equal(v.decoPresets["2"].name, "可用");
});

test("预设：保存/套用包含九图、Z、路径与显示状态", () => {
  const v = vars({
    background_image1: "town",
    foreground_image1: "forest",
    show_background1: false,
    decoImageZ: { deco_bg1: 7 }
  });
  v.decoImagePath = {
    background1: "img/decorations/ml/background1/town.png",
    foreground1: "img/decorations/ml/foreground1/forest.png"
  };
  const slot = D.savePreset(v, 1, "夜景");
  assert.equal(slot, 1);
  assert.equal(v.decoPresets[1].name, "夜景");
  assert.equal(v.decoPresets[1].background1, "town");
  assert.equal(v.decoPresets[1].foreground1, "forest");
  assert.equal(v.decoPresets[1].decoImageZ.deco_bg1, 7);
  assert.equal(v.decoPresets[1].decoImagePath.foreground1, "img/decorations/ml/foreground1/forest.png");
  assert.equal(v.decoPresets[1].showBackground1, false);

  v.background_image1 = "none";
  v.foreground_image1 = "none";
  v.decoImageZ = {};
  v.decoImagePath = {};
  assert.equal(D.applyPreset(v, 1), true);
  assert.equal(v.background_image1, "town");
  assert.equal(v.foreground_image1, "forest");
  assert.equal(v.decoImageZ.deco_bg1, 7);
  assert.equal(v.decoImagePath.foreground1, "img/decorations/ml/foreground1/forest.png");
  assert.equal(v.show_background1, false);
});

test("滤镜：夜间/雨天输出颜色与亮度；关闭时清空；只作用于声明层", () => {
  const setup = { Locations: { get: () => "beach" }, locations: { beach: { parent: "town", outside: 1 } } };
  const env = {
    setup,
    Weather: { skyState: "night", name: "heavyPrecipitation", bloodMoon: false },
    vars: vars({ background_image1: "beach", background_image2: "town", decoAutoBgFilterEnabled: true }),
    filterLayers: ["background1", "background2"]
  };
  const overlay = D.computeOverlay(env);
  assert.equal(overlay.decoration_background1.alpha, 0.6);
  assert.equal(overlay.decoration_background1.brightness, -0.7);
  assert.equal(overlay.decoration_background1.blend, "multiply");
  assert.equal(overlay.decoration_background2.alpha, 0.6);
  assert.equal(overlay.decoration_foreground1, undefined);

  assert.deepEqual(D.computeOverlay(Object.assign({}, env, { filterLayers: ["foreground1"] })), {});
  const off = D.computeOverlay(Object.assign({}, env, {
    vars: vars({ decoAutoBgFilterEnabled: false, background_image1: "beach" })
  }));
  assert.deepEqual(off, {});
});

test("滤镜：已知天气沿用旧亮度表，未知天气读原版 darkenFactor.sky", () => {
  const setup = { Locations: { get: () => "beach" }, locations: { beach: { parent: "town", outside: 1 } } };
  const base = {
    setup,
    vars: vars({ background_image1: "beach", decoAutoBgFilterEnabled: true }),
    filterLayers: ["background1"]
  };
  const heavy = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "heavyClouds", current: () => ({ name: "heavyClouds", darkenFactor: { sky: 0.1 } }) }
  }));
  assert.equal(heavy.decoration_background1.brightness, -0.2, "已知天气不能被参数化改回 -0.05");

  const clear = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "clear", current: () => ({ name: "clear", darkenFactor: { sky: 0 } }) }
  }));
  assert.equal(clear.decoration_background1.brightness, 0, "晴天必须保持原亮度，不能被未知天气兜底压暗");

  const blizzard = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "blizzard", current: () => ({ name: "blizzard", darkenFactor: { sky: 0.8 } }) }
  }));
  assert.equal(blizzard.decoration_background1.brightness, -0.63, "未知天气按 0.15 + 0.6×sky 推算");
});

test("滤镜：雪天改用 screen 冷白，雾天叠低浓度灰白 veil", () => {
  const setup = { Locations: { get: () => "beach" }, locations: { beach: { parent: "town", outside: 1 } } };
  const base = {
    setup,
    vars: vars({ background_image1: "beach", decoAutoBgFilterEnabled: true }),
    filterLayers: ["background1"]
  };
  const snow = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "lightPrecipitation", precipitation: "snow", fog: 0.2, current: () => ({ name: "lightPrecipitation", darkenFactor: { sky: 0.4 } }) }
  }));
  const s = snow.decoration_background1;
  assert.equal(s.blend, "screen", "雪天不能再用 multiply 压暗");
  assert.ok(s.alpha > 0.2 && s.alpha < 0.3, "冷白染色应在 0.2–0.3");
  assert.equal(s.brightness, -0.1, "雪天亮度最多 -0.1");
  assert.ok(s.veil && s.veil.blend === "screen", "雪天要带 veil");
  assert.ok(s.veil.alpha >= 0.03 && s.veil.alpha <= 0.12, "雪天 veil 也要压到 0.12 上限内");

  const foggy = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "lightClouds", fog: 0.8, current: () => ({ name: "lightClouds", darkenFactor: { sky: 0 } }) }
  }));
  const f = foggy.decoration_background1;
  assert.ok(f.veil, "雾浓度 0.8 必须产生 veil");
  assert.equal(f.veil.alpha, 0.08, "(0.8-0.4)*0.2 = 0.08");
  assert.equal(f.veil.blend, "screen");
  assert.equal(f.veil.color, "hsl(210, 10%, 70%)", "veil 底色必须是 70% 中性灰，不能再是高亮灰白");

  const clear = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "lightClouds", fog: 0.1, current: () => ({ name: "lightClouds", darkenFactor: { sky: 0 } }) }
  }));
  assert.equal(clear.decoration_background1.veil, null, "默认低雾不应给 veil");

  const threshold = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "lightClouds", fog: 0.4, current: () => ({ name: "lightClouds", darkenFactor: { sky: 0 } }) }
  }));
  assert.equal(threshold.decoration_background1.veil, null, "0.4 及以下属于普通阴天，不得泛白");

  const dense = D.computeOverlay(Object.assign({}, base, {
    Weather: { skyState: "day", name: "lightClouds", fog: 1, current: () => ({ name: "lightClouds", darkenFactor: { sky: 0 } }) }
  }));
  assert.equal(dense.decoration_background1.veil.alpha, 0.12, "浓雾也得封在 0.12 上限");
});

test("滤镜：强度百分比同时缩放染色、亮度与 veil", () => {
  const setup = { Locations: { get: () => "beach" }, locations: { beach: { parent: "town", outside: 1 } } };
  const env = {
    setup,
    Weather: { skyState: "night", name: "heavyPrecipitation", fog: 0.8 },
    vars: vars({ background_image1: "beach", decoAutoBgFilterEnabled: true, decoFilterStrength: 50 }),
    filterLayers: ["background1"]
  };
  const o = D.computeOverlay(env).decoration_background1;
  assert.equal(o.alpha, 0.3);
  assert.equal(o.brightness, -0.35);
  assert.equal(o.veil.alpha, 0.04, "(0.8-0.4)*0.2*50% = 0.04");
});

test("滤镜过渡：mixOverlay 只插值 α/亮度，颜色切换靠淡入", () => {
  const from = { color: "hsl(210, 70%, 15%)", blend: "multiply", alpha: 0.6, veil: null };
  const to = { color: "hsl(30, 80%, 65%)", blend: "multiply", alpha: 0.6, veil: { color: "hsl(210, 12%, 80%)", blend: "screen", alpha: 0.2 } };
  assert.equal(D.mixOverlay(from, to, 0).alpha, 0, "换色时旧色先退场");
  assert.equal(D.mixOverlay(from, to, 0.5).alpha, 0.3);
  assert.equal(D.mixOverlay(from, to, 1).alpha, 0.6);
  assert.equal(D.mixOverlay(from, to, 1).veil.alpha, 0.2);
  assert.equal(D.mixOverlay(null, to, 1).alpha, 0.6, "没有旧值时按目标淡入");
  assert.equal(D.mixOverlay(null, null, 1), null);
});

test("滤镜渲染：screen 混合与 veil 第二遍都写进画布", () => {
  const calls = [];
  const fakeCtx = () => {
    const ctx = {
      fillStyle: "", globalAlpha: 1, globalCompositeOperation: "source-over",
      fillRect() { calls.push(["fill", ctx.fillStyle]); },
      drawImage() { calls.push(["draw", ctx.globalCompositeOperation, ctx.globalAlpha]); },
      canvas: { width: 512, height: 256 }
    };
    return ctx;
  };
  const Renderer = {
    RenderingPipeline: [],
    createCanvas() { return fakeCtx(); }
  };
  const step = D.ensureOverlayStep(Renderer);
  const image = { width: 512, height: 256 };
  step.render(image, { decoColorOverlay: { color: "hsl(200, 30%, 88%)", blend: "screen", alpha: 0.24, veil: { color: "hsl(210, 12%, 80%)", blend: "screen", alpha: 0.1 } } });
  assert.ok(calls.some((c) => c[0] === "draw" && c[1] === "screen"), "雪天染色必须用 screen");
  const draws = calls.filter((c) => c[0] === "draw");
  assert.equal(draws.length, 3, "底图 + 染色 + veil 共三次 drawImage");
});

test("默认关闭：未声明自动背景时 refresh 不换图、passage 不接管", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({ location: "home", background_image1: "forest", show_background1: false, decoAutoBgLocations: ["home"] });
  D.refresh({ vars: v, setup });
  assert.equal(v.background_image1, "forest", "refresh 不得隐式应用自动背景");
  assert.equal(v.show_background1, false);
  assert.equal(D.applyAutoOnPassage({ vars: v, setup }), "none");
  assert.equal(v.background_image1, "forest");
});

test("自动背景：开启后 passage 自动收录当前有图地点，移除后不再回流", () => {
  const setup = {
    Locations: { get: () => "bathroom" },
    locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 }, bathroom: { parent: "home", outside: 0 } }
  };
  const catalog = ["home", "town"];
  const v = vars({ location: "home", background_image1: "forest", decoAutoBgEnabled: true });
  assert.equal(D.ensureAutoLocation(v, setup, catalog), "home", "当前浴室无图时应落到有图的 home");
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["home"], "开启后 passage 自动写入白名单");
  assert.equal(D.applyAutoOnPassage({ vars: v, setup, catalog }), "home");
  assert.equal(v.background_image1, "home");

  const removed = vars({ location: "home", decoAutoBgEnabled: true, decoAutoBgLocations: ["home", "town"], decoAutoBgExcluded: ["home"] });
  assert.equal(D.ensureAutoLocation(removed, setup, catalog), "none", "显式移除的地点不得被自动收录");
  assert.deepEqual(Array.from(removed.decoAutoBgLocations), ["home", "town"], "自动收录不得清空玩家名单");
  assert.equal(D.applyAutoBackground(removed, setup, catalog), "none", "当前地点被排除时不得拿父级 town 顶替");
});

test("自动背景：备份玩家原图/显示，重复匹配不覆盖备份，关闭后完整恢复", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({
    location: "home", background_image1: "forest", show_background1: false,
    decoAutoBgEnabled: true, decoAutoBgLocations: ["home"]
  });
  assert.equal(D.applyAutoBackground(v, setup, ["home"]), "home");
  assert.equal(v.background_image1, "home");
  assert.equal(v.show_background1, true);
  assert.equal(v.decoAutoBgActive, true);
  assert.equal(v.decoAutoBgBackup, "forest");
  assert.equal(v.decoAutoBgBackupShow, false);

  D.applyAutoBackground(v, setup, ["home"]);
  assert.equal(v.decoAutoBgBackup, "forest", "第二次匹配不得把自动图当成玩家原图备份");

  assert.equal(D.restoreAutoBackground(v), true);
  assert.equal(v.background_image1, "forest");
  assert.equal(v.show_background1, false);
  assert.equal(v.decoAutoBgActive, false);
  assert.equal(v.decoAutoBgSource, undefined);
  assert.equal(v.decoAutoBgBackup, undefined);
});

test("自动关闭后 passage 立即恢复玩家原图，不把自动图留在背景上", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({ location: "home", background_image1: "forest", show_background1: false, decoAutoBgEnabled: true, decoAutoBgLocations: ["home"] });
  assert.equal(D.applyAutoOnPassage({ vars: v, setup }), "home");
  assert.equal(v.background_image1, "home");
  v.decoAutoBgEnabled = false;
  assert.equal(D.applyAutoOnPassage({ vars: v, setup }), "none");
  assert.equal(v.background_image1, "forest");
  assert.equal(v.show_background1, false);
  assert.equal(v.decoAutoBgActive, false);
});

test("自动前景：与背景共用地点名单，只接管 foreground1，关闭后恢复玩家前景", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({ location: "home", foreground_image1: "town", show_foreground1: false, decoAutoFgEnabled: true });
  assert.equal(D.ensureAutoLocation(v, setup, ["home"]), "home", "只开前景也必须自动收录当前地点");
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["home"], "前景与背景共用同一份地点名单");
  assert.equal(D.applyAutoOnPassage({ vars: v, setup, catalog: ["home"] }), "home");
  assert.equal(v.foreground_image1, "home");
  assert.equal(v.show_foreground1, true);
  assert.equal(v.decoAutoFgActive, true);
  assert.equal(v.decoAutoFgBackup, "town");
  assert.equal(v.decoAutoFgBackupShow, false);
  assert.equal(v.background_image1, undefined, "只开前景不得写背景");

  v.decoAutoFgEnabled = false;
  assert.equal(D.applyAutoOnPassage({ vars: v, setup }), "none");
  assert.equal(v.foreground_image1, "town");
  assert.equal(v.show_foreground1, false);
  assert.equal(v.decoAutoFgActive, false);
  assert.equal(v.decoAutoFgSource, undefined);
  assert.equal(v.decoAutoFgBackup, undefined);
});

test("自动前景：背景+前景同时开启时共用一次地点匹配，各自备份与恢复", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({
    location: "home", background_image1: "forest", show_background1: false,
    foreground_image1: "town", show_foreground1: false,
    decoAutoBgEnabled: true, decoAutoFgEnabled: true
  });
  assert.equal(D.applyAutoOnPassage({ vars: v, setup, catalog: ["home"] }), "home");
  assert.equal(v.background_image1, "home");
  assert.equal(v.foreground_image1, "home");
  assert.equal(v.decoAutoBgBackup, "forest");
  assert.equal(v.decoAutoFgBackup, "town");
  assert.deepEqual(Array.from(v.decoAutoBgLocations), ["home"], "只写一份共享名单");

  v.decoAutoBgEnabled = false;
  v.decoAutoFgEnabled = false;
  assert.equal(D.applyAutoOnPassage({ vars: v, setup }), "none");
  assert.equal(v.background_image1, "forest");
  assert.equal(v.foreground_image1, "town");
  assert.equal(v.show_background1, false);
  assert.equal(v.show_foreground1, false);
});

test("预设：套用前先恢复玩家原背景并关闭自动，避免立即被地点覆盖", () => {
  const setup = { Locations: { get: () => "home" }, locations: { world: { parent: undefined, outside: 1 }, home: { parent: "world", outside: 0 } } };
  const v = vars({ location: "home", background_image1: "forest", show_background1: false, decoAutoBgEnabled: true, decoAutoBgLocations: ["home"] });
  assert.equal(D.savePreset(v, 1, "森林"), 1);
  assert.equal(D.applyAutoBackground(v, setup, ["home"]), "home");
  assert.equal(v.background_image1, "home");
  assert.equal(D.applyPreset(v, 1), true);
  assert.equal(v.background_image1, "forest");
  assert.equal(v.show_background1, false);
  assert.equal(v.decoAutoBgEnabled, false);
  assert.equal(v.decoAutoBgActive, false);
});

test("叠色应用到图层：写 brightness / decoColorOverlay，并清缓存", () => {
  const layers = {
    decoration_background1: { name: "decoration_background1", cachedProcessing: "old" },
    decoration_background2: { name: "decoration_background2", cachedProcessing: "old" }
  };
  const overlay = {
    decoration_background1: { color: "hsl(210,70%,15%)", alpha: .6, brightness: -.2 },
    decoration_background2: { color: "hsl(210,70%,15%)", alpha: .6, brightness: -.2 }
  };
  const changed = D.applyOverlay(layers, overlay);
  assert.equal(changed, 2);
  assert.equal(layers.decoration_background1.brightness, -.2);
  assert.equal(layers.decoration_background1.cachedProcessing, null);
  assert.equal(layers.decoration_background1.decoColorOverlay.color, "hsl(210,70%,15%)");
});

test("注册图层：无 Renderer 不抛；只看实际渲染模型让位；char.layers 声明不误判；原生模式补 9 层", () => {
  assert.deepEqual(D.registerLayers(null), { mode: "unavailable", added: 0 });

  const external = {
    CanvasModels: { main: { width: 256, height: 256, frames: 2, layers: { decoration_background1: { name: "decoration_background1" } } } }
  };
  assert.deepEqual(D.registerLayers(external), { mode: "external", added: 0 });

  const cacheExternal = {
    CanvasModels: { main: { width: 256, height: 256, frames: 2, layers: {} } },
    CanvasModelCaches: { main: { slot: { layers: { decoration_background1: { name: "decoration_background1" } } } } }
  };
  assert.deepEqual(D.registerLayers(cacheExternal), { mode: "external", added: 0 });

  const template = { width: 256, height: 256, frames: 2, layers: {} };
  const cached = { main: { slot: { layers: {}, layerList: [] } } };
  const native = {
    CanvasModels: { main: template },
    CanvasModelCaches: cached,
    RenderingPipeline: [],
    createCanvas() { return { canvas: {} }; }
  };
  const result = D.registerLayers(native);
  assert.equal(result.mode, "native");
  assert.equal(result.added, 9);
  assert.equal(Object.keys(template.layers).length, 9);
  assert.equal(Object.keys(cached.main.slot.layers).length, 9);
  assert.equal(template.layers.decoration_background1.zfn(), -30);
  assert.equal(template.layers.decoration_background1.showfn(), true);
  assert.equal(template.layers.decoration_background1.srcfn(), undefined);

  /* 同 id 旧版本先注册时，旧 def 会留在配置里；更新后必须被新 def 覆盖。
     旧 def 的 srcfn 固定返回旧字符串，新 def 在无 State 时返回 undefined。 */
  template.layers.decoration_background1 = {
    name: "decoration_background1", __mlDeco: true,
    srcfn() { return "img/decorations/background1/old.png"; }, showfn() { return true; }, zfn() { return -30; }
  };
  D.registerLayers(native);
  assert.equal(template.layers.decoration_background1.srcfn(), undefined);

  /* 原模组经 maplebirch.char.use() 注册时，5.6.2 只把它收进 char.layers，
     main/pet 仍可能为空；仅凭声明让位会让两套都不画。只有侦到实际模型
     上的原模组层才必须撤回灯台的 9 层。 */
  const originalLayers = {};
  for (const layer of D.LAYERS) originalLayers["decoration_" + layer.id] = { name: "decoration_" + layer.id };
  const previous = globalThis.maplebirch;
  try {
    globalThis.maplebirch = { char: { layers: [{ target: "main", layers: originalLayers }] } };
    const declaredOnly = D.registerLayers(native);
    assert.equal(declaredOnly.mode, "native");
    assert.equal(Object.keys(template.layers).length, 9);
    assert.equal(Object.keys(cached.main.slot.layers).length, 9);

    native.CanvasModels.pet = { layers: originalLayers };
    const yielded = D.registerLayers(native);
    assert.equal(yielded.mode, "external");
    assert.equal(Object.keys(template.layers).length, 0);
    assert.equal(Object.keys(cached.main.slot.layers).length, 0);
    assert.equal(Object.keys(native.CanvasModels.pet.layers).length, 9);
    assert.equal(D.mode(), "external");
  } finally {
    if (previous === undefined) delete globalThis.maplebirch;
    else globalThis.maplebirch = previous;
  }
});

test("刷新重绘：优先 redraw 当前 main 模型（重新 compile，含新接入九层），无模型再回落 composeLayersAgain", () => {
  let redraws = 0;
  let composes = 0;
  const template = { width: 256, height: 256, frames: 2, layers: {} };
  const model = { name: "main", canvas: {}, layers: { body: { show: true } }, layerList: [], redraw() { redraws++; } };
  const cached = { main: { slot: model } };
  const renderer = {
    CanvasModels: { main: template },
    CanvasModelCaches: cached,
    RenderingPipeline: [],
    lastModel: model,
    composeLayersAgain() { composes++; },
    createCanvas() { return { canvas: {} }; }
  };
  assert.equal(D.registerLayers(renderer).mode, "native");
  for (const name of Object.keys(model.layers)) {
    if (name.startsWith("decoration_")) model.layers[name].show = true;
  }
  const v = vars({ decoAutoBgEnabled: false });
  const previous = globalThis.Renderer;
  globalThis.Renderer = renderer;
  try {
    D.refresh({ vars: v, setup: {} });
    assert.equal(redraws, 1, "必须重新 compile，而不是只重排旧 specs");
    assert.equal(composes, 0, "有 main 模型时不应只走 composeLayersAgain");
    assert.equal(model.layers.decoration_background1.show, false, "重绘前必须复位 show，showfn 才会重新求值");
    assert.equal(model.layers.body.show, true, "不得动游戏原生图层");

    renderer.lastModel = null;
    model.canvas = null;
    D.refresh({ vars: v, setup: {} });
    assert.equal(composes, 1, "没有可用 main 模型时回落到旧规格重排");
  } finally {
    if (previous === undefined) delete globalThis.Renderer;
    else globalThis.Renderer = previous;
  }
});

test("叠加步：只处理带 decoColorOverlay 的图层，重复注册不重复入管线，并移除原模组 decoOverlay", () => {
  const pipeline = [{ name: "decoOverlay" }, { name: "brightness" }];
  const stamps = [];
  const Renderer = {
    RenderingPipeline: pipeline,
    createCanvas() {
      const canvas = { width: 10, height: 10 };
      return {
        canvas,
        fillRect() {},
        drawImage() {},
        set globalAlpha(v) { stamps.push(["alpha", v]); },
        set globalCompositeOperation(v) { stamps.push(["op", v]); }
      };
    }
  };
  const first = D.ensureOverlayStep(Renderer);
  const second = D.ensureOverlayStep(Renderer);
  assert.equal(first.name, "mlDecoOverlay");
  assert.equal(second, first);
  assert.equal(pipeline.some(s => s.name === "decoOverlay"), false);
  assert.equal(pipeline.filter(s => s.name === "mlDecoOverlay").length, 1);
  const step = first;
  assert.equal(step.condition({ decoColorOverlay: { color: "#000", alpha: .5 } }), true);
  assert.equal(step.condition({}), false);
});

/* ---- 1.7.0：逐层透明度/混合、场景预设、自定义本地图 ---- */

test("1.7.0 层级参数：alpha 缺省 1、越界夹紧；composite 只认白名单", () => {
  const v = vars({ decoImageAlpha: { background1: 0.25, foreground1: -3, foreground2: 8, foreground3: "0.5" }, decoImageComposite: { background1: "multiply", foreground1: "nope", foreground2: "screen" } });
  assert.equal(D.layerAlpha(D.LAYERS[0], v), 0.25);
  assert.equal(D.layerAlpha(D.LAYERS[1], v), 1, "缺省不透明");
  assert.equal(D.layerAlpha(D.LAYERS[4], v), 0, "负数夹到 0");
  assert.equal(D.layerAlpha(D.LAYERS[5], v), 1, ">1 夹到 1");
  assert.equal(D.layerAlpha(D.LAYERS[6], v), 0.5, "数字字符串可读");
  assert.equal(D.layerComposite(D.LAYERS[0], v), "multiply");
  assert.equal(D.layerComposite(D.LAYERS[4], v), "source-over", "非法混合退回 source-over");
  assert.equal(D.layerComposite(D.LAYERS[5], v), "screen");
});

test("1.7.0 本地图：只收 data:image PNG/WebP/JPEG；优先于图库；清标记后回退", () => {
  const v = vars({ background_image1: "town", decoImageLocal: { background1: true } });
  assert.equal(D.setLocalImage("background1", "blob:https://x/y"), false, "CSP 下 blob 不可用");
  assert.equal(D.setLocalImage("bad id", "data:image/png;base64,AAAA"), false);
  assert.equal(D.setLocalImage("background1", "data:image/png;base64,AAAA"), true);
  assert.equal(D.imagePath(D.LAYERS[0], v), "data:image/png;base64,AAAA");
  D.clearLocalImage("background1");
  assert.equal(D.imagePath(D.LAYERS[0], v), "img/decorations/ml/background1/town.png");
});

test("1.7.0 场景预设：保存地点/alpha/混合，按地点链命中并应用，手动应用会关闭场景自动", () => {
  const v = vars({
    background_image1: "beach", foreground_image1: "home",
    decoImageAlpha: { background1: 0.4 }, decoImageComposite: { background1: "multiply" },
    decoImageLocal: { foreground1: true }
  });
  const slot = D.savePreset(v, 7, "海滩", ["beach"]);
  assert.equal(slot, 7);
  assert.deepEqual(Array.from(v.decoPresets[7].locations), ["beach"]);
  assert.equal(v.decoPresets[7].decoImageAlpha.background1, 0.4);
  assert.equal(v.decoPresets[7].decoImageComposite.background1, "multiply");
  assert.equal(v.decoPresets[7].decoImageLocal.foreground1, true);

  const setup = { Locations: { get: () => "beach" }, locations: { world: {}, beach: { parent: "world" }, changingroom: { parent: "beach" } } };
  const info = D.locationInfo(vars({ location: "changingroom" }), setup);
  const match = D.scenePresetFor(v, info);
  assert.equal(match.slot, 7);
  assert.equal(match.preset.name, "海滩");

  v.decoAutoSceneEnabled = true;
  v.background_image1 = "town";
  const applied = D.applySceneOnPassage(v, setup);
  assert.equal(applied, 7);
  assert.equal(v.background_image1, "beach");
  assert.equal(v.decoImageAlpha.background1, 0.4);
  assert.equal(v.decoImageComposite.background1, "multiply");
  assert.equal(v.decoAutoSceneSlot, 7);

  assert.equal(D.applyPreset(v, 7), true);
  assert.equal(v.decoAutoSceneEnabled, false, "手动套预设应关闭场景自动，避免下一 passage 被覆盖");
  assert.equal("decoAutoSceneSlot" in v, false);
});

test("1.7.0 配置导出：alpha/混合/本地标记/场景自动往返", () => {
  const v = vars({
    background_image1: "town",
    decoImageAlpha: { background1: 0.3 },
    decoImageComposite: { background1: "overlay" },
    decoImageLocal: { foreground1: true },
    decoAutoSceneEnabled: true,
    decoPresets: { 1: { name: "场景", locations: ["town"], decoImageAlpha: { background1: 0.2 } } }
  });
  const dump = D.exportDeco(v);
  assert.equal(dump.imageAlpha.background1, 0.3);
  assert.equal(dump.imageComposite.background1, "overlay");
  assert.equal(dump.local.foreground1, true);
  assert.equal(dump.auto.scene, true);
  assert.deepEqual(Array.from(dump.presets["1"].locations), ["town"]);
  assert.equal(dump.presets["1"].decoImageAlpha.background1, 0.2);

  const fresh = vars();
  assert.equal(D.importDeco(fresh, dump).ok, true);
  assert.equal(fresh.decoImageAlpha.background1, 0.3);
  assert.equal(fresh.decoImageComposite.background1, "overlay");
  assert.equal(fresh.decoImageLocal.foreground1, true);
  assert.equal(fresh.decoAutoSceneEnabled, true);
  assert.deepEqual(Array.from(fresh.decoPresets["1"].locations), ["town"]);
});

test("1.7.0 syncLayerParams：main / pet / cache 槽的 alpha 与 composite 同步", () => {
  function makeLayer() {
    return { __mlDeco: true, alpha: 1, compositeOperation: "source-over", defaultOptions: { alpha: 1, compositeOperation: "source-over" } };
  }
  const main = { layers: { decoration_background1: makeLayer() } };
  const pet = { layers: { decoration_background1: makeLayer() } };
  const cached = { layers: { decoration_background1: makeLayer() } };
  const Renderer = { CanvasModels: { main, pet }, CanvasModelCaches: { main: { a: cached } } };
  const v = { decoImageAlpha: { background1: 0.35 }, decoImageComposite: { background1: "screen" } };
  D.syncLayerParams(Renderer, v);
  for (const model of [main, pet, cached]) {
    const layer = model.layers.decoration_background1;
    assert.equal(layer.alpha, 0.35);
    assert.equal(layer.compositeOperation, "screen");
    assert.equal(layer.defaultOptions.alpha, 0.35);
    assert.equal(layer.defaultOptions.compositeOperation, "screen");
  }
});

/* 干净的原生 Renderer：CanvasModels 无原模组九层，只有 externalModInstalled()
   命中才会让位。用于覆盖 1.7.4 新增的 ModLoader 检测入口（此前无直接单测）。 */
function cleanRenderer() {
  return {
    CanvasModels: { main: { width: 256, height: 256, frames: 2, layers: {} } },
    CanvasModelCaches: { main: { slot: { layers: {}, layerList: [] } } },
    RenderingPipeline: [],
    createCanvas() { return { canvas: {} }; }
  };
}

test("1.7.4 externalModInstalled：已加载清单命中前景背景模组即让位，地点图包不误判", () => {
  const previousDoc = globalThis.document;
  const previousMu = globalThis.modUtils;
  globalThis.modUtils = undefined;
  try {
    globalThis.document = { getElementById: (id) => id === "MyConfig_field_NowLoadedModeList_r" ? { value: "前景背景模组 v5.12.0\n另一个模组" } : null };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "external", "已加载清单含前景背景模组必须让位");

    globalThis.document = { getElementById: (id) => id === "MyConfig_field_NowLoadedModeList_r" ? { value: "decorations image pack v5.0.0" } : null };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "native", "图包名不得误判为前景背景模组");

    globalThis.document = { getElementById: (id) => id === "MyConfig_field_NowLoadedModeList_r" ? { value: "地点图包 v5.0.0" } : null };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "native", "地点图包不含前景背景关键词，不触发让位");
  } finally {
    if (previousDoc === undefined) delete globalThis.document; else globalThis.document = previousDoc;
    if (previousMu === undefined) delete globalThis.modUtils; else globalThis.modUtils = previousMu;
  }
});

test("1.7.4 externalModInstalled：getAllModInfoByFromType 按名称与主版本号判定", () => {
  const previousDoc = globalThis.document;
  const previousMu = globalThis.modUtils;
  globalThis.document = undefined;
  try {
    globalThis.modUtils = {
      getAllModInfoByFromType: () => [{ name: "前景背景模组", from: "IndexDB", mod: { version: "5.12.0" } }]
    };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "external", "5.x 前景背景模组命中");

    globalThis.modUtils = {
      getAllModInfoByFromType: () => [{ name: "前景背景模组", from: "IndexDB", mod: { version: "4.9.0" } }]
    };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "native", "旧 4.x 模组不应让位");

    globalThis.modUtils = {
      getAllModInfoByFromType: () => [{ name: "decorations image pack", from: "IndexDB", mod: { version: "5.0.0" } }]
    };
    assert.equal(D.registerLayers(cleanRenderer()).mode, "native", "图包名必须被排除");
  } finally {
    if (previousDoc === undefined) delete globalThis.document; else globalThis.document = previousDoc;
    if (previousMu === undefined) delete globalThis.modUtils; else globalThis.modUtils = previousMu;
  }
});

test("滤镜三档：默认天气、电影感只调色、天气+电影感两者叠加", () => {
  const setup = { Locations: { get: () => "beach" }, locations: { beach: { parent: "town", outside: 1 } } };
  const weather = { skyState: "night", name: "heavyPrecipitation", bloodMoon: false };
  const run = (extra) => D.computeOverlay({
    setup,
    Weather: weather,
    vars: vars(Object.assign({ background_image1: "beach", decoAutoBgFilterEnabled: true }, extra)),
    filterLayers: ["background1"]
  }).decoration_background1;

  const w = run({});
  assert.equal(w.grade, null, "默认天气档不做电影感调色");
  assert.equal(w.alpha, 0.6);
  assert.equal(w.brightness, -0.7);

  const c = run({ decoFilterMode: "cinema" });
  assert.equal(c.alpha, 0, "电影感档不叠天气染色");
  assert.equal(c.brightness, 0, "电影感档不吃天气压暗");
  assert.equal(c.veil, null, "电影感档不叠雾幕");
  assert.equal(c.grade.contrast, 1.06);
  assert.equal(c.grade.saturate, 1.03);
  assert.equal(c.grade.split.alpha, 0.1);

  const b = run({ decoFilterMode: "both" });
  assert.equal(b.alpha, 0.6, "天气+电影感保留天气染色");
  assert.equal(b.brightness, -0.7);
  assert.equal(b.grade.contrast, 1.06);

  const half = run({ decoFilterMode: "cinema", decoFilterStrength: 50 });
  assert.equal(half.grade.contrast, 1.03, "强度 50% 时对比按比例减半");
  assert.equal(half.grade.saturate, 1.015);
  assert.equal(half.grade.split.alpha, 0.05);

  assert.equal(D.filterMode({ decoFilterMode: "乱写" }), "weather", "非法值回落天气档");
  assert.deepEqual(D.FILTER_MODES, ["weather", "cinema", "both"]);
});
