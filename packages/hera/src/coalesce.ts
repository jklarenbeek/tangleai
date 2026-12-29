/** Equal requests that overlap share one run: the second caller gets the first one's promise. A finished run is forgotten. */
export function coalesceRuns<Request,Result>(perform:(request:Request)=>Promise<Result>):{run(request:Request):Promise<Result>}{
  const pending=new Map<string,Promise<Result>>();
  return {run(request:Request){
    request=structuredClone(request);const key=JSON.stringify(request),active=pending.get(key);if(active)return active;
    const work=perform(request).finally(()=>pending.delete(key));pending.set(key,work);return work;
  }};
}
