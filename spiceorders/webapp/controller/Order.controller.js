sap.ui.define(
  [
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "choam/spiceorders/model/formatter"
  ],
  (Controller, JSONModel, MessageToast, MessageBox, formatter) => {
    "use strict";

    return Controller.extend("choam.spiceorders.controller.Order", {
      formatter: formatter,

      onInit() {
        const router = this.getOwnerComponent().getRouter();

        this.getView().setModel(
          new JSONModel({ itemsTitle: "", isEditMode: false }),
          "orderView"
        );

        router
          .getRoute("RouteOrder")
          .attachPatternMatched(this._onOrderMatched, this);
        router.attachBeforeRouteMatched(this._onBeforeRouteMatched, this);
      },

      onEdit() {
        this._clearFieldErrors();
        this.byId("orderPage").setHeaderExpanded(true);
        this._setEditMode(true);
      },

      onSave() {
        const view = this.getView();
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const isOrderValid = this._validateOrder();

        if (!isOrderValid) {
          this.byId("orderPage").setHeaderExpanded(true);
          MessageBox.error(resourceBundle.getText("orderValidationError"));
          return;
        }

        view.setBusy(true);
        view.getModel().submitChanges({
          groupId: "changes",
          success: (data) => {
            const batchResponses = data.__batchResponses || [];
            const hasFailedChange = batchResponses.some(
              (response) => response.message
            );

            view.setBusy(false);

            if (hasFailedChange) {
              MessageBox.error(resourceBundle.getText("orderSaveError"));
              return;
            }

            MessageToast.show(resourceBundle.getText("orderSaved"));
            this._setEditMode(false);
          },
          error: () => {
            view.setBusy(false);
            MessageBox.error(resourceBundle.getText("orderSaveError"));
          }
        });
      },

      onCancel() {
        this._discardChanges();
      },

      onCustomerChange() {
        this._validateCustomer();
      },

      onDeliveryDateChange() {
        this._validateDeliveryDate();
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

      _onBeforeRouteMatched() {
        const isEditMode = this.getView()
          .getModel("orderView")
          .getProperty("/isEditMode");

        if (isEditMode) {
          this._discardChanges();
        }
      },

      _discardChanges() {
        this.getView().getModel().resetChanges();
        this._setEditMode(false);
      },

      _validateOrder() {
        const isCustomerValid = this._validateCustomer();
        const isDeliveryDateValid = this._validateDeliveryDate();

        return isCustomerValid && isDeliveryDateValid;
      },

      _validateCustomer() {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const customerSelect = this.byId("orderCustomerSelect");
        const isCustomerChosen = customerSelect.getSelectedKey() !== "";
        const errorText = isCustomerChosen
          ? ""
          : resourceBundle.getText("customerRequiredError");

        this._setFieldError(customerSelect, errorText);

        return isCustomerChosen;
      },

      _validateDeliveryDate() {
        const datePicker = this.byId("orderDeliveryDatePicker");
        const errorText = this._getDeliveryDateError(datePicker);
        const isDeliveryDateValid = errorText === "";

        this._setFieldError(datePicker, errorText);

        return isDeliveryDateValid;
      },

      _getDeliveryDateError(datePicker) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const isEmpty = datePicker.getValue().trim() === "";

        if (isEmpty) {
          return resourceBundle.getText("deliveryDateRequiredError");
        }

        const isValidDate = datePicker.isValidValue();

        if (!isValidDate) {
          return resourceBundle.getText("deliveryDateInvalidError");
        }

        const order = this.getView().getBindingContext();
        const isBeforeOrderDate =
          order.getProperty("DeliveryDate") < order.getProperty("OrderDate");

        if (isBeforeOrderDate) {
          return resourceBundle.getText("deliveryDateTooEarlyError");
        }

        return "";
      },

      _clearFieldErrors() {
        this._setFieldError(this.byId("orderCustomerSelect"), "");
        this._setFieldError(this.byId("orderDeliveryDatePicker"), "");
      },

      _setFieldError(field, errorText) {
        const hasError = errorText !== "";

        field.setValueState(hasError ? "Error" : "None");
        field.setValueStateText(errorText);
      },

      _setEditMode(isEditMode) {
        this.getView()
          .getModel("orderView")
          .setProperty("/isEditMode", isEditMode);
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
