'use strict';
// Original inputs were captured on 6e1d5b5, before extraction.
const test=require('node:test');
const assert=require('node:assert/strict');
const {measure}=require('./clear.js');

for(const boss of ['oni','vesper','redline','deadair']){
  test(boss+' reproduces its reference clear tick for tick',()=>{
    const fixture=require('./fixtures/'+boss+'.json');
    assert.equal(fixture.boss,boss);
    assert.deepEqual(measure(fixture),fixture.expected);
  });
}
