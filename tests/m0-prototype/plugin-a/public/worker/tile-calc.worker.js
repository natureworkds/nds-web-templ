self.onmessage = event => {
  const { lng, lat } = event.data || {};
  self.postMessage({
    projectedX: Math.round((Number(lng) + 180) * 10),
    projectedY: Math.round((90 - Number(lat)) * 10),
    workerOk: true
  });
};
