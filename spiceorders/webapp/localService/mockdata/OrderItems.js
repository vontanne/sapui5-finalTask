exports.updateEntry = async function (
  keyValues,
  updatedData,
  patchData,
  odataRequest
) {
  const unitPriceAsText = Number(updatedData.UnitPrice).toFixed(2);

  await this.base.updateEntry(
    keyValues,
    { ...updatedData, UnitPrice: unitPriceAsText },
    odataRequest
  );
};
