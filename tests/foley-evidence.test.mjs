import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import {createHash} from 'node:crypto';
const root=new URL('../',import.meta.url),hash=p=>createHash('sha256').update(fs.readFileSync(new URL(p,root))).digest('hex'),dir='docs/v4-qa/audio/';
const report=JSON.parse(fs.readFileSync(new URL('docs/v5-qa/audio/physics-foley-results.json',root)));
test('V5 sound evidence matches actual physics and audio code; real stereo braking, loaded/airborne wheels and scaled touchdown passed all three rates',()=>{
 for(const [file,h] of Object.entries(report.sourceSha256))assert.equal(hash(file),h,'Audio/physics source changed: rerun tests/ride-foley.mjs');
 assert.equal(Object.keys(report.sourceSha256).length,6);assert(report.highSpeedTrace.kmh>75);assert(report.hardLanding.airtime>1);assert(report.hardLanding.verticalSpeed>report.softLanding.verticalSpeed*3);
 assert.deepEqual(report.sampleRates.map(r=>r.sampleRate),[44100,48000,96000]);
 for(const r of report.sampleRates){assert.equal(r.rotorBeforeBrakeRms,0);assert(r.rotorOnRms>.04&&r.tireScrubOnRms>.014&&r.brakeFullMixDifferenceRms>.04);assert.deepEqual(r.leverEvents,['leverOn','leverOff']);
  assert(r.frontRms>.04&&r.rearRms>.04&&r.firstAxleSeparationMs>1&&r.realRearEvents>3&&r.chainRms>.003&&r.suspensionRms>.0006);
  assert(r.midAirAxleRms<.0001&&r.midAirGritRms<.0001&&r.midAirRotorRms<.0001&&r.midAirSuspensionRms<.0001&&r.midAirWindRms>.03);assert(r.hardLandingRms>r.softLandingRms*1.8);assert(r.maxNativeOutputPeak<.98&&r.maxAdjacentChange<.36)}
});
test('published audible comparison is stereo, below clipping and uses the same calibrated loudness target for both halves',()=>{
 const j=JSON.parse(fs.readFileSync(new URL(dir+'audition.json',root)));assert.equal(j.targetForEachHalfLUFS,-19);
 for(const [name,q] of Object.entries(j.files)){assert.equal(hash(dir+name),q.sha256);assert.equal(q.codec_name,'mp3');assert.equal(q.channels,2);assert.equal(q.sample_rate,'48000');assert(Number(q.decoded_truePeakDBTP)<-1);assert(Math.abs(Number(q.decoded_iLUFS)+19)<1);assert(Number(q.duration)>6)}
});
