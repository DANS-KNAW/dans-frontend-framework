import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

export function RetryCountdown({ attempt, endsAt }: { attempt: number; endsAt: number }) {
  const { t } = useTranslation("submit");
  const calc = () => Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  const [seconds, setSeconds] = useState(calc);

  useEffect(() => {
    const id = setInterval(() => setSeconds(calc()), 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return <>{t("retryAttempt", { attempt, seconds })}</>;
}