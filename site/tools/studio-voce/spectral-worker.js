'use strict';
importScripts('dsp-engine.js');
self.onmessage=({data})=>{
  try{
    const out=self.StudioVoceDSP.spectralProcessChannel(new Float32Array(data.samples), data.rate, data.options,
      value=>self.postMessage({type:'progress',value}));
    self.postMessage({type:'done',samples:out.buffer},[out.buffer]);
  }catch(error){self.postMessage({type:'error',message:error.message});}
};
