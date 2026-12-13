import { OPERATOR } from './operator'

export function ImpressumPage() {
  return (
    <section>
      <h1>Impressum</h1>

      <h2>Angaben gemäß § 5 DDG</h2>
      <p>
        {OPERATOR.name}
        <br />
        {OPERATOR.street}
        <br />
        {OPERATOR.city}
        <br />
        Deutschland
      </p>

      <h2>Kontakt</h2>
      <p>
        E-Mail: <a href={`mailto:${OPERATOR.email}`}>{OPERATOR.email}</a>
      </p>

      <h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2>
      <p>
        {OPERATOR.name}
        <br />
        {OPERATOR.street}
        <br />
        {OPERATOR.city}
      </p>

      <h2>Hinweis</h2>
      <p>
        Value Screener ist ein privates, nicht-kommerzielles Projekt. Die Inhalte stellen keine Anlageberatung und keine
        Empfehlung zum Kauf oder Verkauf von Wertpapieren dar.
      </p>
    </section>
  )
}
