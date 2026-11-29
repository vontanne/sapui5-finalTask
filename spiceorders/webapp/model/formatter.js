sap.ui.define(["sap/ui/model/odata/type/Decimal"], (Decimal) => {
  "use strict";

  const amountType = new Decimal(undefined, { precision: 15, scale: 2 });

  const statusTextKeys = {
    NEW: "statusNew",
    IN_TRANSIT: "statusInTransit",
    DELIVERED: "statusDelivered",
    CANCELLED: "statusCancelled"
  };

  const statusStates = {
    NEW: "Information",
    IN_TRANSIT: "Warning",
    DELIVERED: "Success",
    CANCELLED: "Error"
  };

  return {
    statusText(status) {
      const resourceBundle = this.getOwnerComponent()
        .getModel("i18n")
        .getResourceBundle();

      return statusTextKeys[status]
        ? resourceBundle.getText(statusTextKeys[status])
        : status;
    },

    statusState(status) {
      return statusStates[status] || "None";
    },

    rowTotal(quantity, unitPrice) {
      const isRowIncomplete = !quantity || !unitPrice;

      if (isRowIncomplete) {
        return "";
      }

      const rowTotal = (quantity * Number(unitPrice)).toFixed(2);

      return amountType.formatValue(rowTotal, "string");
    },

    isItemShown(removedItemIds, itemId) {
      const isRemoved = removedItemIds.includes(itemId);

      return !isRemoved;
    },

    isFullScreenButtonVisible(isPhone, layout) {
      const isFullScreen = layout === "MidColumnFullScreen";

      return !isPhone && !isFullScreen;
    },

    isExitFullScreenButtonVisible(isPhone, layout) {
      const isFullScreen = layout === "MidColumnFullScreen";

      return !isPhone && isFullScreen;
    }
  };
});
