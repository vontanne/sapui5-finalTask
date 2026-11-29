sap.ui.define(["sap/ui/core/mvc/Controller"], (Controller) => {
  "use strict";

  return Controller.extend("choam.spiceorders.controller.OrderNotFound", {
    onInit() {
      this.getOwnerComponent()
        .getRouter()
        .getTarget("TargetOrderNotFound")
        .attachDisplay(this._onOrderNotFoundDisplayed, this);
    },

    onShowAllOrders() {
      this.getOwnerComponent().getRouter().navTo("RouteMain");
    },

    _onOrderNotFoundDisplayed() {
      this.getView()
        .getModel("appView")
        .setProperty("/layout", "TwoColumnsMidExpanded");
    }
  });
});
