sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "choam/spiceorders/model/formatter"
  ],
  (Controller, JSONModel, formatter) => {
    "use strict";

    return Controller.extend("choam.spiceorders.controller.Order", {
      formatter: formatter,

      onInit() {
        const router = this.getOwnerComponent().getRouter();

        this.getView().setModel(new JSONModel({ itemsTitle: "" }), "orderView");

        router
          .getRoute("RouteOrder")
          .attachPatternMatched(this._onOrderMatched, this);
      },

      onItemsUpdateFinished(event) {
        const total = event.getParameter("total");
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();

        this.getView()
          .getModel("orderView")
          .setProperty(
            "/itemsTitle",
            resourceBundle.getText("orderItemsTitle", [total])
          );
      },

      onFullScreen() {
        this.getView()
          .getModel("appView")
          .setProperty("/layout", "MidColumnFullScreen");
      },

      onExitFullScreen() {
        this.getView()
          .getModel("appView")
          .setProperty("/layout", "TwoColumnsMidExpanded");
      },

      onClose() {
        this.getOwnerComponent().getRouter().navTo("RouteMain");
      },

      _onOrderMatched(event) {
        const orderId = event.getParameter("arguments").orderId;
        const isOrderNumber = /^\d+$/.test(orderId);
        const appViewModel = this.getView().getModel("appView");
        const isFullScreen =
          appViewModel.getProperty("/layout") === "MidColumnFullScreen";

        if (!isFullScreen) {
          appViewModel.setProperty("/layout", "TwoColumnsMidExpanded");
        }

        if (!isOrderNumber) {
          this._showOrderNotFound();
          return;
        }

        this.getView().bindElement({
          path: `/Orders(${orderId})`,
          parameters: { expand: "Customer,Items/Product" },
          events: { change: this._onBindingChange.bind(this) }
        });
      },

      _onBindingChange() {
        const isOrderFound = Boolean(
          this.getView().getElementBinding().getBoundContext()
        );

        if (!isOrderFound) {
          this._showOrderNotFound();
        }
      },

      _showOrderNotFound() {
        this.getOwnerComponent()
          .getRouter()
          .getTargets()
          .display("TargetOrderNotFound");
      }
    });
  }
);
