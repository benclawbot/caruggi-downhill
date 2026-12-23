// Optional, test-only: no baked records are shipped or initialized in the game.
import {BikePhysics} from '../dist/physics.js';
import {RaceRecorder,ReplayPlayer,sampleRun,timeAtStation} from '../dist/js/race-history.js';
import {testRider} from './ride-pilot.mjs';
export function recordedRace(course,{cornerUse=.64,assist=0,dt=1/30,limit=550,delay=0}={}){
 const b=new BikePhysics(course),rec=new RaceRecorder(course,b.state),splits={};
 for(let i=0;i<Math.ceil(limit/dt)&&!b.state.finished;i++){
  const c=b.state.clock<delay?{steer:0,brake:1,pedal:0,assist}:testRider(b,{cornerUse,assist,course});b.update(dt,c);rec.capture(b.state,b.events);
  for(const e of b.events)if(e.type==='checkpoint')splits[e.index]=e.time;
 }if(!b.state.finished)throw Error('Ride did not finish: '+course.id+' at '+b.state.s);
 return {run:rec.finish(b.state),splits,summary:{time:b.state.clock,s:b.state.s,crashes:b.state.crashes,landings:b.state.lands}};
}
export function replayAtBest(run,angle='auto',f=.54){
 const h=run.highlights[0];if(!h)throw Error('No real jump in fixture');const player=new ReplayPlayer(run,{highlights:true});player.setAngle(angle);return player.seek(h.start+(h.end-h.start)*f);
}
export function raceAtStation(playerRun,pbRun,s){
 const t=timeAtStation(playerRun,s);return {time:t,player:sampleRun(playerRun,t),ghost:sampleRun(pbRun,t)};
}
