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

      _onOrderMatched(event) {
        const orderId = event.getParameter("arguments").orderId;

        this.getView()
          .getModel("appView")
          .setProperty("/layout", "TwoColumnsMidExpanded");

        if (!/^\d+$/.test(orderId)) {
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
        if (!this.getView().getElementBinding().getBoundContext()) {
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
