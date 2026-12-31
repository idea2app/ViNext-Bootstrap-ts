"use client";

import { FormSwitch, Icon } from "idea-react";
import { observer } from "mobx-react";
import { FC, HTMLAttributes } from "react";

import systemStore from "../models/System";
import { useI18n } from "./I18nProvider";

const LightSwitch: FC<HTMLAttributes<HTMLDivElement>> = observer(
  ({ className = "", ...props }) => {
    const { t } = useI18n();

    return (
      <div
        className={`d-flex align-items-center text-white ${className}`}
        {...props}
      >
        <Icon name="moon" />

        <div className="ps-2 pe-1 d-flex align-items-center">
          <FormSwitch
            aria-label={t("theme")}
            checked={systemStore.colorScheme === "light"}
            onChange={systemStore.toggleColorScheme}
          />
        </div>
        <Icon name="sun" />
      </div>
    );
  },
);
export default LightSwitch;
