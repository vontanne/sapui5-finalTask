exports.generateKey = function () {
  const isFirstNewOrder = this.lastOrderId === undefined;

  if (isFirstNewOrder) {
    const initialOrders = require("./Orders.json");

    this.lastOrderId = Math.max(...initialOrders.map((order) => order.OrderID));
  }

  this.lastOrderId += 1;

  return this.lastOrderId;
};

exports.addEntry = async function (order, odataRequest) {
  const newItems = order.Items || [];

  delete order.Items;
  await this.base.addEntry(order, odataRequest);

  const orderItems = await this.base.getEntityInterface("OrderItems");
  const allItems = await orderItems.fetchEntries({}, odataRequest);
  let lastItemId = Math.max(0, ...allItems.map((item) => item.ItemID));

  for (const newItem of newItems) {
    lastItemId += 1;
    await orderItems.addEntry(
      { ...newItem, ItemID: lastItemId, OrderID: order.OrderID },
      odataRequest
    );
  }
};

exports.updateEntry = async function (
  keyValues,
  updatedData,
  patchData,
  odataRequest
) {
  const totalAsText = Number(updatedData.Total).toFixed(2);

  await this.base.updateEntry(
    keyValues,
    { ...updatedData, Total: totalAsText },
    odataRequest
  );
};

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
