// Prepare only an explicitly separate local QA copy. The real Site has no QA seed,
// test controls, artificial opponents or test page; it always begins with no ghost.
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {getCourse} from '../dist/tour.mjs';import {recordedRace} from './race-v5-fixture.mjs';
const src=fileURLToPath(new URL('../dist/',import.meta.url)),dst=process.argv[2]&&path.resolve(process.argv[2]);
if(!dst||dst===path.resolve(src)||!fs.existsSync(path.join(dst,'index.html')))throw Error('Supply a disposable preview dist/ containing the game; do not use release dist/.');
const {run,splits}=recordedRace(getCourse('lisbon'));if(!run.eligible||!run.highlights.length)throw Error('No eligible Lisbon run with actual jumps');
fs.writeFileSync(path.join(dst,'qa-lisbon-record.json'),JSON.stringify({run,splits}));
fs.copyFileSync(fileURLToPath(new URL('./tour-v5-browser.html',import.meta.url)),path.join(dst,'qa-v5.html'));
console.log('Prepared isolated test-only mobile/browser fixture, Lisbon:',run.time.toFixed(2),'seconds,',run.rows.length,'poses');
