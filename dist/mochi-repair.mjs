import { fitFestival, repair } from './mochi-jury.mjs';

const $ = (id) => document.getElementById(id);
const key = 'miko-mochi-repair-v1';
const sources = { paper: 'Paper', ribbon: 'Ribbon' };
const fallbacks = {
  single: 'one read',
  always: 'read both',
  stale: 'fall back after revision 1',
};
let old = {};
try {
  old = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const valid = (recipe) =>
  recipe &&
  Object.hasOwn(sources, recipe.source) &&
  Object.hasOwn(fallbacks, recipe.fallback);
let sealed =
  valid(old.sealed) &&
  fitFestival(old.sealed.source, old.sealed.fallback).qualifies
    ? old.sealed
    : null;
let revealed = !!sealed && old.revealed === true;
let last = valid(old.last) ? old.last : null;

function persist() {
  try {
    localStorage.setItem(key, JSON.stringify({ sealed, revealed, last }));
  } catch {}
}
function title(recipe) {
  return sources[recipe.source] + ' first · ' + fallbacks[recipe.fallback];
}
function rainLine(recipe) {
  const result = repair('rain', recipe.source, recipe.fallback);
  let decision = 'within the rain budget.';
  if (result.filled < 7) decision = 'too few correct boxes.';
  else if (result.reads > 10) decision = 'over the rain budget.';
  return (
    '<b>' +
    title(recipe) +
    '</b> · ' +
    result.filled +
    '/8 correct · ' +
    result.reads +
    ' reads · ' +
    decision
  );
}
function drawRain() {
  $('rain-desk').hidden = !sealed;
  $('rain-test').hidden = revealed;
  if (!revealed) return;
  $('rain-slip').innerHTML =
    '<p><strong>First sealed result</strong><br>' +
    rainLine(sealed) +
    '</p>' +
    '<p>Rain delayed six Ribbon amendments. The saved festival recipe had to open Paper six extra times. You can now change the recipe above and test on these revealed orders.</p>' +
    (last &&
    (last.source !== sealed.source || last.fallback !== sealed.fallback)
      ? '<p><strong>Practice replay</strong><br>' + rainLine(last) + '</p>'
      : '');
}
function drawFit() {
  if (!last) return;
  const run = fitFestival(last.source, last.fallback);
  $('fit').innerHTML =
    '<h3>' +
    title(last) +
    '</h3><ul><li>Blossom · ' +
    run.blossom.filled +
    '/20 correct · ' +
    run.blossom.regressed +
    ' previously correct Ribbon orders lost</li><li>Lantern · ' +
    run.lantern.filled +
    '/20 correct</li><li>Both fairs · ' +
    run.reads +
    ' / 50 lookups</li></ul>' +
    (run.qualifies
      ? '<p><b>Silver Sieve earned.</b> Four Blossom orders still have the original flavor on both copies. Inspect another source or ask the customer before promising a fix.</p>'
      : '<p>Compare both quality checks and the lookup budget. Each fallback costs one additional read.</p>');
}
$('test-recipe').addEventListener('click', () => {
  last = { source: $('primary-slip').value, fallback: $('fallback').value };
  if (!sealed && fitFestival(last.source, last.fallback).qualifies)
    sealed = { ...last };
  persist();
  drawFit();
  drawRain();
});
$('rain-test').addEventListener('click', () => {
  if (!sealed) return;
  revealed = true;
  persist();
  drawRain();
});
if (last) {
  $('primary-slip').value = last.source;
  $('fallback').value = last.fallback;
}
drawFit();
drawRain();
