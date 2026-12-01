/** Distance-only heuristic: deliberately no claim of body/form recognition. */
export class RepCounter {
  count = 0;
  phase: 'calibrating' | 'up' | 'down' = 'calibrating';
  private samples: number[] = [];
  private top = 0;
  private at = 0;
  private last = 0;
  private smooth = 0;
  reset() { this.phase='calibrating'; this.samples=[]; this.smooth=0; this.last=0; }
  sample(distance: number, valid: boolean, now: number) {
    if (!valid || !Number.isFinite(distance) || distance < .12 || distance > 1.2) {this.reset();return false;}
    if (this.last && now-this.last>600) this.reset();
    this.last=now;
    this.smooth=this.smooth ? this.smooth*.65+distance*.35 : distance;
    if(this.phase==='calibrating') {
      this.samples.push(distance);if(this.samples.length>25)this.samples.shift();
      if(this.samples.length===25 && Math.max(...this.samples)-Math.min(...this.samples)<.06) {
        this.top=this.samples.reduce((a,b)=>a+b)/25;
        if(this.top>=.32){this.phase='up';this.at=now;}
      }
      return false;
    }
    if(this.phase==='up' && this.smooth<this.top-Math.max(.12,this.top*.28) && now-this.at>350) {this.phase='down';this.at=now;}
    else if(this.phase==='down') {
      if(now-this.at>8000){this.reset();return false;}
      if(this.smooth>this.top-.045 && now-this.at>350){this.count++;this.phase='up';this.at=now;return true;}
    }
    return false;
  }
}
