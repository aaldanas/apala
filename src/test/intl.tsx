import { render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { ReactElement } from "react";
import es from "../../messages/es.json";
import eu from "../../messages/eu.json";

const messages = { es, eu };

/** Renderiza un componente con los textos reales de Apala en el idioma indicado. */
export function renderWithIntl(ui: ReactElement, locale: "es" | "eu" = "es") {
  return render(
    <NextIntlClientProvider locale={locale} messages={messages[locale]}>
      {ui}
    </NextIntlClientProvider>,
  );
}
