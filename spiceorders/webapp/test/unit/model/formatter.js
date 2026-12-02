sap.ui.define(
  [
    "sap/ui/thirdparty/qunit-2",
    "sap/base/i18n/Localization",
    "sap/ui/model/resource/ResourceModel",
    "choam/spiceorders/model/formatter"
  ],
  (QUnit, Localization, ResourceModel, formatter) => {
    "use strict";

    const resourceModel = new ResourceModel({
      bundleName: "choam.spiceorders.i18n.i18n",
      supportedLocales: [""],
      fallbackLocale: ""
    });
    const controllerMock = {
      getOwnerComponent() {
        return { getModel: () => resourceModel };
      }
    };

    QUnit.module("Formatter", {
      before() {
        Localization.setLanguage("en");
      }
    });

    QUnit.test("statusText translates the status code", (assert) => {
      const statusText = formatter.statusText.bind(controllerMock);

      assert.strictEqual(statusText("NEW"), "New");
      assert.strictEqual(statusText("IN_TRANSIT"), "In Transit");
      assert.strictEqual(statusText("DELIVERED"), "Delivered");
      assert.strictEqual(statusText("CANCELLED"), "Cancelled");
      assert.strictEqual(statusText("UNKNOWN"), "UNKNOWN");
    });

    QUnit.test("statusState gives each status its colour", (assert) => {
      assert.strictEqual(formatter.statusState("NEW"), "Information");
      assert.strictEqual(formatter.statusState("IN_TRANSIT"), "Warning");
      assert.strictEqual(formatter.statusState("DELIVERED"), "Success");
      assert.strictEqual(formatter.statusState("CANCELLED"), "Error");
      assert.strictEqual(formatter.statusState("UNKNOWN"), "None");
    });

    QUnit.test("orderTitle shows the order number or 'New order'", (assert) => {
      const orderTitle = formatter.orderTitle.bind(controllerMock);

      assert.strictEqual(orderTitle(1032), "Order 1032");
      assert.strictEqual(orderTitle(undefined), "New order");
    });

    QUnit.test("rowTotal multiplies quantity and price per unit", (assert) => {
      assert.strictEqual(formatter.rowTotal(3, "1000.00"), "3,000.00");
      assert.strictEqual(formatter.rowTotal(400, "300.00"), "120,000.00");
      assert.strictEqual(formatter.rowTotal(1, undefined), "");
    });

    QUnit.test("isItemShown hides removed rows", (assert) => {
      assert.ok(formatter.isItemShown([72], 73));
      assert.notOk(formatter.isItemShown([72], 72));
    });

    QUnit.test("customerDetail prefers the saved customer", (assert) => {
      assert.strictEqual(
        formatter.customerDetail("House Corrino", "House Ecaz"),
        "House Corrino"
      );
      assert.strictEqual(
        formatter.customerDetail(undefined, "House Ecaz"),
        "House Ecaz"
      );
    });

    QUnit.test("full screen buttons follow the layout on desktop", (assert) => {
      const isPhone = false;

      assert.ok(
        formatter.isFullScreenButtonVisible(isPhone, "TwoColumnsMidExpanded")
      );
      assert.notOk(
        formatter.isFullScreenButtonVisible(isPhone, "MidColumnFullScreen")
      );
      assert.ok(
        formatter.isExitFullScreenButtonVisible(isPhone, "MidColumnFullScreen")
      );
      assert.notOk(
        formatter.isExitFullScreenButtonVisible(
          isPhone,
          "TwoColumnsMidExpanded"
        )
      );
    });

    QUnit.test("full screen buttons are hidden on phones", (assert) => {
      const isPhone = true;

      assert.notOk(
        formatter.isFullScreenButtonVisible(isPhone, "TwoColumnsMidExpanded")
      );
      assert.notOk(
        formatter.isExitFullScreenButtonVisible(isPhone, "MidColumnFullScreen")
      );
    });
  }
);
