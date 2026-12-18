// Saved extrapolation begins immediately after the fitted/detected sequence.
export function extrapolationStart(result){return result?.fit?.length||result?.detection?.length||0;}
export function timelineFrameCount(video,result){
 return Math.max(video?.frames||0,result?.detection?.length||0,result?.fit?.length||0,extrapolationStart(result)+(result?.extrapolation?.length||0));
}
