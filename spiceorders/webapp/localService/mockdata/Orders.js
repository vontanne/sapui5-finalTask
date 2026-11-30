exports.removeEntry = async function (keyValues, odataRequest) {
  const orderItems = await this.base.getEntityInterface("OrderItems");
  const itemsOfOrder = await orderItems.fetchEntries(
    { OrderID: keyValues.OrderID },
    odataRequest
  );

  for (const item of itemsOfOrder) {
    await orderItems.removeEntry({ ItemID: item.ItemID }, odataRequest);
  }

  await this.base.removeEntry(keyValues, odataRequest);
};
