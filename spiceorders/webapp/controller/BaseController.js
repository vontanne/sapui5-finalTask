sap.ui.define(
  ["sap/ui/core/mvc/Controller", "sap/m/MessageBox"],
  (Controller, MessageBox) => {
    "use strict";

    return Controller.extend("choam.spiceorders.controller.BaseController", {
      navToSafely(routeName, parameters) {
        const router = this.getOwnerComponent().getRouter();
        const isCurrentPage =
          router.getURL(routeName, parameters) ===
          router.getHashChanger().getHash();

        if (isCurrentPage) {
          return;
        }

        this.askBeforeDiscarding(() => router.navTo(routeName, parameters));
      },

      askBeforeDiscarding(continueAction) {
        const resourceBundle = this.getOwnerComponent()
          .getModel("i18n")
          .getResourceBundle();
        const discardAction = resourceBundle.getText("discardButton");
        const hasUnsavedChanges = this.hasUnsavedChanges();

        if (!hasUnsavedChanges) {
          continueAction();
          return;
        }

        MessageBox.confirm(resourceBundle.getText("discardChangesQuestion"), {
          actions: [discardAction, MessageBox.Action.CANCEL],
          emphasizedAction: discardAction,
          onClose: (action) => {
            const isDiscardConfirmed = action === discardAction;

            if (isDiscardConfirmed) {
              this.discardChanges();
              continueAction();
            }
          }
        });
      },

      hasUnsavedChanges() {
        return this.getOwnerComponent().getModel().hasPendingChanges();
      },

      discardChanges() {
        const allChanges = undefined;
        const shouldAbortDeferredRequests = true;
        const shouldDeleteCreatedEntities = true;

        this.getOwnerComponent()
          .getModel()
          .resetChanges(
            allChanges,
            shouldAbortDeferredRequests,
            shouldDeleteCreatedEntities
          );
      }
    });
  }
);
