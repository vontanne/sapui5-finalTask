sap.ui.define(
  [
    "choam/spiceorders/controller/BaseController",
    "sap/ui/model/json/JSONModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/library",
    "choam/spiceorders/model/formatter"
  ],
  (
    BaseController,
    JSONModel,
    Filter,
    FilterOperator,
    MessageToast,
    MessageBox,
    mobileLibrary,
    formatter
  ) => {
    "use strict";

    return BaseController.extend("choam.spiceorders.controller.Order", {
      formatter: formatter,

      onInit() {
        const router = this.getOwnerComponent().getRouter();
        const viewModel = new JSONModel({
          itemsTitle: "",
          itemCount: 0,
          isEditMode: false,
          isCreateMode: false,
          chosenCustomer: null,
          removedItemIds: [],
          usedProductIds: [],
          productCount: null
        });

        this.getView().setModel(viewModel, "orderView");
        this.getOwnerComponent()
          .getModel()
          .read("/Products/$count", {
            success: (productCount) =>
              viewModel.setProperty("/productCount", Number(productCount))
          });

        this._itemTemplate =
          this.byId("orderItemsTable").getBindingInfo("items").template;

        router
          .getRoute("RouteOrder")
          .attachPatternMatched(this._onOrderMatched, this);
        router
          .getRoute("RouteNewOrder")
          .attachPatternMatched(this._onNewOrderMatched, this);
        router.attachBeforeRouteMatched(this._onBeforeRouteMatched, this);
      },

      onExit() {
        this._itemTemplate.destroy();
      },

      onEdit() {
        this._clearFieldErrors();
        this.byId("orderPage").setHeaderExpanded(true);
        this._setEditMode(true);
      },

      onSave() {
        const view = this.getView();
        const appView = this.getOwnerComponent().getRootControl();
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const order = view.getBindingContext();
        const isOrderValid = this._validateOrder();
        const isCreateMode = view
          .getModel("orderView")
          .getProperty("/isCreateMode");

        if (!isOrderValid) {
          this.byId("orderPage").setHeaderExpanded(true);
          MessageBox.error(resourceBundle.getText("orderValidationError"));
          return;
        }

        const hasItems = this._getShownItems().length > 0;

        if (!hasItems) {
          MessageBox.error(resourceBundle.getText("orderItemsRequiredError"));
          return;
        }

        this._removeItemsOnSave();
        appView.setBusy(true);
        view.getModel().submitChanges({
          groupId: "changes",
          success: (data) => {
            const batchResponses = data.__batchResponses || [];
            const hasFailedChange = batchResponses.some(
              (response) => response.message
            );

            appView.setBusy(false);

            if (hasFailedChange) {
              this._handleSaveError();
              return;
            }

            if (isCreateMode) {
              this._showCreatedOrder(
                order,
                this._getCreatedOrderId(batchResponses)
              );
              return;
            }

            this._showSavedOrder(order);
          },
          error: () => {
            appView.setBusy(false);
            this._handleSaveError();
          }
        });
      },

      onCancel() {
        const isCreateMode = this.getView()
          .getModel("orderView")
          .getProperty("/isCreateMode");

        this.askBeforeDiscarding(() => {
          this._leaveEditMode();

          if (isCreateMode) {
            this.getOwnerComponent().getRouter().navTo("RouteMain");
          }
        });
      },

      onDelete() {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const orderId = this.getView()
          .getBindingContext()
          .getProperty("OrderID");

        MessageBox.confirm(
          resourceBundle.getText("deleteOrderQuestion", [orderId]),
          {
            actions: [MessageBox.Action.DELETE, MessageBox.Action.CANCEL],
            emphasizedAction: MessageBox.Action.DELETE,
            onClose: (action) => {
              const isDeleteConfirmed = action === MessageBox.Action.DELETE;

              if (isDeleteConfirmed) {
                this._deleteOrder();
              }
            }
          }
        );
      },

      onCustomerChange(event) {
        const chosenCustomer = event
          .getParameter("selectedItem")
          .getBindingContext()
          .getObject();

        this._validateCustomer();
        this.getView()
          .getModel("orderView")
          .setProperty("/chosenCustomer", chosenCustomer);
      },

      onDeliveryDateChange() {
        this._validateDeliveryDate();
      },

      onItemsUpdateFinished() {
        this._updateItemsTitle();
        this._updateUsedProducts();
      },

      onAddItem() {
        const itemsBinding = this.byId("orderItemsTable").getBinding("items");
        const isCreateMode = this.getView()
          .getModel("orderView")
          .getProperty("/isCreateMode");
        const isAtEnd = true;

        if (isCreateMode) {
          itemsBinding.create({ Quantity: 1 }, isAtEnd);
        } else {
          const orderId = this.getView()
            .getBindingContext()
            .getProperty("OrderID");
          const newItem = { OrderID: orderId, Quantity: 1 };
          const withoutExpand = { expand: "" };

          itemsBinding.create(newItem, isAtEnd, withoutExpand);
        }

        this._updateItemsTitle();
      },

      onDeleteItem(event) {
        const item = event.getParameter("listItem").getBindingContext();
        const isNewItem = Boolean(item.isTransient());

        if (isNewItem) {
          item.delete();
        } else {
          this._removeSavedItem(item);
        }

        this._updateItemsTitle();
        this._updateUsedProducts();
        this._updateOrderTotal();
      },

      onItemProductChange(event) {
        const productSelect = event.getSource();
        const item = productSelect.getBindingContext();
        const product = productSelect
          .getSelectedItem()
          .getBindingContext()
          .getObject();
        const model = item.getModel();

        model.setProperty("Unit", product.Unit, item);
        model.setProperty("UnitPrice", product.UnitPrice, item);
        this._validateItemProduct(productSelect);
        this._updateUsedProducts();
        this._updateOrderTotal();
      },

      onItemQuantityChange(event) {
        this._validateItemQuantity(event.getSource());
        this._updateOrderTotal();
      },

      onSendEmail() {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const order = this.getView().getBindingContext();
        const orderId = order.getProperty("OrderID");
        const customerName = order.getProperty("Customer/Name");
        const orderLink = window.location.href;

        mobileLibrary.URLHelper.triggerEmail(
          null,
          resourceBundle.getText("sendEmailSubject", [orderId]),
          resourceBundle.getText("sendEmailMessage", [
            orderId,
            customerName,
            orderLink
          ])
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
        this.navToSafely("RouteMain");
      },

      _onOrderMatched(event) {
        const orderId = event.getParameter("arguments").orderId;
        const isOrderNumber = /^\d+$/.test(orderId);

        this._showOrderColumn();

        if (!isOrderNumber) {
          this._showOrderNotFound();
          return;
        }

        this._showOrder(Number(orderId));
      },

      _showOrder(orderId) {
        this._orderId = orderId;
        this.getView().bindElement({
          path: `/Orders(${orderId})`,
          parameters: { expand: "Customer" },
          events: { change: this._onBindingChange.bind(this) }
        });
        this._showOrderItems(orderId);
      },

      _handleSaveError() {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const viewModel = this.getView().getModel("orderView");
        const isEditMode = viewModel.getProperty("/isEditMode");
        const isCreateMode = viewModel.getProperty("/isCreateMode");
        const isSavedOrderEdited = isEditMode && !isCreateMode;

        MessageBox.error(resourceBundle.getText("orderSaveError"));

        if (isSavedOrderEdited) {
          this._showOrder(this._orderId);
        }
      },

      _deleteOrder() {
        const view = this.getView();
        const appView = this.getOwnerComponent().getRootControl();
        const model = view.getModel();
        const order = view.getBindingContext();
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();

        model.remove(order.getPath(), { groupId: "changes" });

        appView.setBusy(true);
        model.submitChanges({
          groupId: "changes",
          success: (data) => {
            const batchResponses = data.__batchResponses || [];
            const hasFailedChange = batchResponses.some(
              (response) => response.message
            );

            appView.setBusy(false);

            if (hasFailedChange) {
              MessageBox.error(resourceBundle.getText("orderDeleteError"));
              return;
            }

            const isDeletedOrderShown = view.getBindingContext() === order;

            MessageToast.show(resourceBundle.getText("orderDeleted"));

            if (isDeletedOrderShown) {
              this.getOwnerComponent().getRouter().navTo("RouteMain");
            }
          },
          error: () => {
            appView.setBusy(false);
            MessageBox.error(resourceBundle.getText("orderDeleteError"));
          }
        });
      },

      async _onNewOrderMatched() {
        const view = this.getView();
        const model = view.getModel();

        this._showOrderColumn();
        view.unbindElement();
        view.setBindingContext(null);
        this._showNewOrderItems();
        await model.metadataLoaded();

        const newOrder = model.createEntry("/Orders", {
          groupId: "changes",
          properties: {
            OrderDate: this._getToday(),
            Status: "NEW",
            Total: "0.00"
          }
        });

        view.setBindingContext(newOrder);
        this._updateItemsTitle();
        this._clearFieldErrors();
        this.byId("orderPage").setHeaderExpanded(true);
        this._setEditMode(true);
        this._setCreateMode(true);
      },

      _getCreatedOrderId(batchResponses) {
        const [createResponse] = batchResponses.flatMap(
          (response) => response.__changeResponses || []
        );

        return createResponse.data.OrderID;
      },

      _showSavedOrder(order) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const isStillEditing = this._isStillEditing(order);

        MessageToast.show(resourceBundle.getText("orderSaved"));

        if (!isStillEditing) {
          return;
        }

        this._leaveEditMode();
        this.byId("orderItemsTable").getBinding("items").refresh();
      },

      _showCreatedOrder(order, orderId) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const isStillEditing = this._isStillEditing(order);
        const isHistoryReplaced = true;

        MessageToast.show(resourceBundle.getText("orderCreated", [orderId]));

        if (!isStillEditing) {
          return;
        }

        this._leaveEditMode();
        this.getOwnerComponent()
          .getRouter()
          .navTo("RouteOrder", { orderId: orderId }, isHistoryReplaced);
      },

      _showOrderColumn() {
        const appViewModel = this.getView().getModel("appView");
        const isFullScreen =
          appViewModel.getProperty("/layout") === "MidColumnFullScreen";

        if (!isFullScreen) {
          appViewModel.setProperty("/layout", "TwoColumnsMidExpanded");
        }
      },

      _showOrderItems(orderId) {
        this.byId("orderItemsTable").bindItems({
          path: "/OrderItems",
          parameters: { expand: "Product" },
          filters: [new Filter("OrderID", FilterOperator.EQ, orderId)],
          template: this._itemTemplate,
          templateShareable: true
        });
      },

      _showNewOrderItems() {
        this.byId("orderItemsTable").bindItems({
          path: "Items",
          template: this._itemTemplate,
          templateShareable: true
        });
      },

      _onBeforeRouteMatched() {
        const isEditMode = this.getView()
          .getModel("orderView")
          .getProperty("/isEditMode");

        if (isEditMode) {
          this._leaveEditMode();
        }
      },

      _leaveEditMode() {
        this.discardChanges();
        this._clearRemovedItems();
        this.getView()
          .getModel("orderView")
          .setProperty("/chosenCustomer", null);
        this._setEditMode(false);
        this._setCreateMode(false);
      },

      _removeSavedItem(item) {
        const model = item.getModel();
        const itemPath = item.getPath();
        const viewModel = this.getView().getModel("orderView");
        const removedItemIds = viewModel.getProperty("/removedItemIds");

        model.resetChanges([itemPath]);
        viewModel.setProperty("/removedItemIds", [
          ...removedItemIds,
          item.getProperty("ItemID")
        ]);
      },

      _removeItemsOnSave() {
        const model = this.getView().getModel();
        const removedItemIds = this.getView()
          .getModel("orderView")
          .getProperty("/removedItemIds");

        removedItemIds.forEach((itemId) => {
          const itemPath = model.createKey("/OrderItems", { ItemID: itemId });

          model.remove(itemPath, { groupId: "changes" });
        });
      },

      _clearRemovedItems() {
        this.getView().getModel("orderView").setProperty("/removedItemIds", []);
      },

      _getShownItems() {
        const removedItemIds = this.getView()
          .getModel("orderView")
          .getProperty("/removedItemIds");

        return this.byId("orderItemsTable")
          .getBinding("items")
          .getAllCurrentContexts()
          .filter((item) =>
            formatter.isItemShown(removedItemIds, item.getProperty("ItemID"))
          );
      },

      _updateItemsTitle() {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const viewModel = this.getView().getModel("orderView");
        const itemCount = this._getShownItems().length;

        viewModel.setProperty(
          "/itemsTitle",
          resourceBundle.getText("orderItemsTitle", [itemCount])
        );
        viewModel.setProperty("/itemCount", itemCount);
      },

      _updateUsedProducts() {
        const usedProductIds = this._getShownItems().map((item) =>
          item.getProperty("ProductID")
        );

        this.getView()
          .getModel("orderView")
          .setProperty("/usedProductIds", usedProductIds);
      },

      _validateOrder() {
        const isCustomerValid = this._validateCustomer();
        const isDeliveryDateValid = this._validateDeliveryDate();
        const areItemsValid = this._validateItems();

        return isCustomerValid && isDeliveryDateValid && areItemsValid;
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

      _validateItems() {
        const shownRows = this.byId("orderItemsTable")
          .getItems()
          .filter((row) => row.getVisible());
        const rowResults = shownRows.map((row) => {
          const isProductValid = this._validateItemProduct(
            this._findRowControl(row, "sap.m.Select")
          );
          const isQuantityValid = this._validateItemQuantity(
            this._findRowControl(row, "sap.m.StepInput")
          );

          return isProductValid && isQuantityValid;
        });

        return rowResults.every((isRowValid) => isRowValid);
      },

      _validateItemProduct(productSelect) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const isProductChosen = productSelect.getSelectedKey() !== "";
        const errorText = isProductChosen
          ? ""
          : resourceBundle.getText("productRequiredError");

        this._setFieldError(productSelect, errorText);

        return isProductChosen;
      },

      _validateItemQuantity(quantityInput) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const quantity = quantityInput.getValue();
        const minQuantity = quantityInput.getMin();
        const maxQuantity = quantityInput.getMax();
        const isWholeNumber = Number.isInteger(quantity);
        const isInRange = quantity >= minQuantity && quantity <= maxQuantity;
        const isQuantityValid = isWholeNumber && isInRange;
        const errorText = isQuantityValid
          ? ""
          : resourceBundle.getText("quantityRangeError", [
              minQuantity,
              maxQuantity
            ]);

        this._setFieldError(quantityInput, errorText);

        return isQuantityValid;
      },

      _findRowControl(row, controlType) {
        const [control] = row.findAggregatedObjects(true, (child) =>
          child.isA(controlType)
        );

        return control;
      },

      _clearFieldErrors() {
        this._setFieldError(this.byId("orderCustomerSelect"), "");
        this._setFieldError(this.byId("orderDeliveryDatePicker"), "");
        this.byId("orderItemsTable")
          .getItems()
          .forEach((row) => {
            this._setFieldError(this._findRowControl(row, "sap.m.Select"), "");
            this._setFieldError(
              this._findRowControl(row, "sap.m.StepInput"),
              ""
            );
          });
      },

      _setFieldError(field, errorText) {
        const hasError = errorText !== "";

        field.setValueState(hasError ? "Error" : "None");
        field.setValueStateText(errorText);
      },

      _updateOrderTotal() {
        const order = this.getView().getBindingContext();
        const items = this._getShownItems();
        const total = items.reduce(
          (sum, item) => sum + this._getRowTotal(item),
          0
        );

        order.getModel().setProperty("Total", total.toFixed(2), order);
      },

      _getRowTotal(item) {
        const quantity = item.getProperty("Quantity");
        const unitPrice = item.getProperty("UnitPrice");
        const isRowIncomplete = !quantity || !unitPrice;

        if (isRowIncomplete) {
          return 0;
        }

        return quantity * Number(unitPrice);
      },

      _isStillEditing(order) {
        const isEditMode = this.getView()
          .getModel("orderView")
          .getProperty("/isEditMode");
        const isSameOrder = this.getView().getBindingContext() === order;

        return isEditMode && isSameOrder;
      },

      _setEditMode(isEditMode) {
        this.getView()
          .getModel("orderView")
          .setProperty("/isEditMode", isEditMode);
      },

      _setCreateMode(isCreateMode) {
        this.getView()
          .getModel("orderView")
          .setProperty("/isCreateMode", isCreateMode);
      },

      _getToday() {
        const now = new Date();

        return new Date(
          Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
        );
      },

      _onBindingChange() {
        const isOrderFound = Boolean(
          this.getView().getElementBinding().getBoundContext()
        );
        const isEditMode = this.getView()
          .getModel("orderView")
          .getProperty("/isEditMode");

        if (isOrderFound || isEditMode) {
          return;
        }

        this._showOrderNotFound();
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
