import { it,expect } from 'vitest';
import { RepCounter } from '../services/repCounter';
function fixture(){const c=new RepCounter();let t=0;return {c,feed:(d:number,n=30,valid=true)=>{for(let i=0;i<n;i++)c.sample(d,valid,t+=70);}};}
it('calibrates at rest and counts complete down/up cycles once',()=>{const {c,feed}=fixture();feed(.6);expect(c.phase).toBe('up');feed(.3);expect(c.count).toBe(0);feed(.6);expect(c.count).toBe(1);feed(.6,100);expect(c.count).toBe(1);feed(.3);feed(.6);expect(c.count).toBe(2);});
it('rejects incomplete movements and signal loss',()=>{const {c,feed}=fixture();feed(.6);feed(.52);feed(.6);expect(c.count).toBe(0);feed(.3);feed(0,1,false);feed(.6);expect(c.count).toBe(0);});
it('rejects long pauses and invalid distances without losing accepted reps',()=>{const {c,feed}=fixture();feed(.6);feed(.3);feed(.6);feed(.3);feed(.3,130);feed(.6);expect(c.count).toBe(1);feed(NaN);expect(c.phase).toBe('calibrating');});
it('cannot calibrate too close to the camera',()=>{const {c,feed}=fixture();feed(.2,80);expect(c.phase).toBe('calibrating');});
