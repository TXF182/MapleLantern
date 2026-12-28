const test = require("node:test");
const assert = require("node:assert/strict");

/* ModHub 命名规约自检（纯规则，不绑定本包源码）。
 * 说明：本包内不存在 modhub-market.js，也没有 COMPANION_ASSET_PATTERN /
 * getAssetSeries 的实现；下面的正则与解析函数是 ModHub 平台侧命名规约的本地副本，
 * 只锁定本包发布包名的归类预期：图包必须 ① 名称命中 image/photo/resource/asset + pack
 * ② 去掉该词后与本体包同系列 ③ 版本段与本体一致；DecorPack 不得被误扫成附属资源。
 * 若将来打包/发布侧在仓库内落地真实实现，应改为从源码导入并删除本文件内副本。 */
const COMPANION = /(?:photo|image|resource|asset)[\s._-]*pack|图包|图片包|资源包|素材包/i;

function getAssetVersionParts(name) {
  return (String(name).match(/\d+(?:\.\d+)+/g) || []).filter(v => /^\d+\.\d+/.test(v));
}

function getAssetSeries(name) {
  const stripped = String(name || "").replace(/\.(?:zip|mod|modpack(?:\.crypt)?)$/ig, "")
    .replace(/(^|[\s._-])v(?=(?:alpha|beta|omega)[\s._-]*\d)/ig, "$1")
    .replace(/(?:for[\s._-]*)?dol[\s._-]*v?\d+(?:\.\d+)+[a-z]?(?=[\s._+-]|$)/ig, "")
    .replace(/(?:version|ver|v)?\d+(?:\.\d+)+[a-z]?(?:[._-](?:fix|hotfix)\d*)?(?=[\s._+-]|$)/ig, "")
    .replace(/(?:^|[\s._-])build[\s._-]*\d+/ig, "")
    .toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, "");
  return stripped.replace(/^(?:dol|mod)+/, "").replace(/(?:dol|mod)+$/, "") || stripped;
}

test("ModHub 附件命名：图库包会被识别成灯台本体的附属资源", () => {
  const core = "MapleLantern-1.5.7.mod.zip";
  const pack = "MapleLantern-ImagePack-1.5.7.mod.zip";
  assert.match(pack, COMPANION);
  const coreSeries = getAssetSeries(core);
  const packSeries = getAssetSeries(pack.replace(COMPANION, ""));
  assert.equal(packSeries, coreSeries, "去掉 ImagePack 后必须与本体同系列");
  assert.equal(getAssetVersionParts(pack).join("."), getAssetVersionParts(core).join("."));
});

test("ModHub 附件命名：DecorPack 不会被误扫成附属资源", () => {
  const core = "MapleLantern-1.5.7.mod.zip";
  const old = "MapleLantern-DecorPack-1.5.7.mod.zip";
  assert.doesNotMatch(old, COMPANION);
  assert.notEqual(getAssetSeries(old), getAssetSeries(core));
});
