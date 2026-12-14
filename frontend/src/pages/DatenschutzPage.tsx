import { useState } from 'react'
import { OPERATOR } from './operator'

const CONTACT_EMAIL = OPERATOR.email

type Language = 'de' | 'en'

/** Privacy policy. The German text is binding; the English one is a translation for information only. */
export function DatenschutzPage() {
  const [language, setLanguage] = useState<Language>('de')
  return (
    <section>
      <nav aria-label="Sprache / Language">
        <button className="btn-link" aria-pressed={language === 'de'} onClick={() => setLanguage('de')}>
          Deutsch
        </button>
        {' | '}
        <button className="btn-link" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>
          English
        </button>
      </nav>
      {language === 'de' ? <GermanText /> : <EnglishText />}
    </section>
  )
}

function GermanText() {
  return (
    <>
      <h1>Datenschutzerklärung</h1>
      <p>Stand: Dezember 2026</p>

      <h2>1. Verantwortlicher</h2>
      <p>
        {OPERATOR.name}
        <br />
        {OPERATOR.street}
        <br />
        {OPERATOR.city}
        <br />
        Deutschland
      </p>
      <p>
        E-Mail: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
      <p>Ein Datenschutzbeauftragter ist nicht bestellt, weil dafür keine gesetzliche Pflicht besteht.</p>

      <h2>2. Worum es geht</h2>
      <p>
        Value Screener ist ein privates, nicht-kommerzielles Projekt, eine Web-App zur Aktienrecherche. Die Inhalte sind
        nur nach einem Login sichtbar. Es gibt keine öffentliche Registrierung: Zugänge (Benutzerkonten und
        persönliche Zugangslinks) vergibt ausschließlich der Verantwortliche.
      </p>
      <p>
        Es gibt kein Tracking, keine Analyse-Werkzeuge, keine Werbung und keinen Newsletter. Die App bindet keine Inhalte
        Dritter ein, also keine Schriftarten, Skripte, Videos, Karten oder Social-Media-Plugins. Alle Bestandteile der
        Seite werden vom eigenen Angebot geladen.
      </p>

      <h2>3. Hosting bei Amazon Web Services (AWS)</h2>
      <p>
        Der Verantwortliche betreibt die App auf Infrastruktur von Amazon Web Services. Hosting-Anbieter ist Amazon Web
        Services EMEA SARL, 38 Avenue John F. Kennedy, L-1855 Luxemburg („AWS“). Datenbank, Server-Funktionen und
        Anwendungsprotokolle liegen in der AWS-Region Frankfurt am Main (eu-central-1).
      </p>
      <p>
        Für die schnelle und sichere Auslieferung nutzt die App das Content-Delivery-Netzwerk Amazon CloudFront. Dabei
        können Anfragen auch über Server außerhalb der EU laufen, insbesondere in den USA (siehe Abschnitt 8).
      </p>
      <p>
        AWS verarbeitet die Daten als Auftragsverarbeiter nach Art. 28 DSGVO. Grundlage ist der
        Auftragsverarbeitungsvertrag von AWS (AWS GDPR Data Processing Addendum), der nach Angaben von AWS Bestandteil
        der AWS-Vertragsbedingungen ist.
      </p>
      <p>
        Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte Interesse besteht im sicheren und zuverlässigen
        Betrieb der App.
      </p>

      <h2>4. Aufruf der App</h2>
      <p>
        Bei jedem Aufruf verarbeitet AWS technisch notwendig Ihre IP-Adresse, Datum und Uhrzeit, die angefragte Adresse
        sowie Angaben Ihres Browsers, um die Anfrage auszuliefern und den Dienst technisch abzusichern, etwa gegen
        Überlastungsangriffe. Der Verantwortliche hat keine Zugriffsprotokolle der Seitenaufrufe eingeschaltet, weder
        bei CloudFront noch bei der Schnittstelle der App (API Gateway). Die App selbst protokolliert nur
        Login-Versuche (auch über Zugangslinks, Abschnitt 5) und eigene Fehlermeldungen ohne IP-Adresse; beide
        Protokolle werden nach 14 Tagen automatisch gelöscht, technisch bedingt mit einer Verzögerung von bis zu etwa 3
        Tagen.
      </p>
      <p>Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO, mit dem berechtigten Interesse an der Bereitstellung der App.</p>

      <h2>5. Login, Nutzerkonto und Sitzung</h2>
      <p>
        <strong>Nutzerkonto:</strong> Für den Login wird ein vom Verantwortlichen vergebener Benutzername verwendet.
        Passwörter werden nur als nicht umkehrbarer Hash (BCrypt) gespeichert. Benutzername und Passwort-Hash bleiben
        gespeichert, solange der Zugang besteht. Der Verantwortliche löscht sie, sobald der Zugang nicht mehr benötigt
        wird oder Sie die Löschung per E-Mail verlangen.
      </p>
      <p>
        <strong>Zugangslink:</strong> Statt mit Benutzername und Passwort kann der Login über einen persönlichen Link
        erfolgen, den der Verantwortliche vergibt. Gespeichert werden nur ein nicht umkehrbarer Hash des Links, eine
        Bezeichnung (kein Name einer Person), Erstellungszeitpunkt, Ablaufdatum (höchstens 90 Tage) und der Zeitpunkt
        der letzten Nutzung. Ein widerrufener Link wird sofort gelöscht, ein abgelaufener automatisch, technisch bedingt
        mit einer Verzögerung von bis zu etwa 48 Stunden. Bei jeder Nutzung werden die IP-Adresse, der Zeitpunkt und das
        Ergebnis protokolliert, bei einem gültigen Link zusätzlich dessen Kennung; für dieses Protokoll gilt dasselbe
        wie für das Login-Protokoll.
      </p>
      <p>
        <strong>Bereitstellung:</strong> Sie sind nicht verpflichtet, Daten anzugeben. Ohne Benutzername und Passwort
        bzw. ohne persönlichen Zugangslink ist jedoch kein Login und damit keine Nutzung der App möglich.
      </p>
      <p>
        <strong>Login-Protokoll:</strong> Bei jedem Login-Versuch werden der eingegebene Benutzername, die IP-Adresse,
        der Zeitpunkt und das Ergebnis protokolliert (erfolgreich bzw. Grund des Fehlschlags). Das Passwort wird nie
        protokolliert. Das Protokoll dient der Erkennung von Angriffen und wird nach 14 Tagen automatisch gelöscht,
        technisch bedingt mit einer Verzögerung von bis zu etwa 3 Tagen.
      </p>
      <p>
        <strong>Schutz vor Passwort-Raten:</strong> Zu viele Login-Versuche von einer IP-Adresse oder zu viele
        Fehlversuche bei einem Konto führen zu einer kurzen Sperre. Dafür wird pro IP-Adresse die Zahl der Versuche
        gespeichert; diese Angaben werden nach etwa einer Stunde nicht mehr verwendet und danach automatisch gelöscht,
        technisch bedingt mit einer Verzögerung von bis zu etwa 48 Stunden. Pro bestehendem Konto wird die Zahl der
        Fehlversuche gespeichert (ohne IP-Adresse). Dieser Zähler wird beim nächsten erfolgreichen Login gelöscht; nach
        einer Sperre wird er nach deren Ende automatisch gelöscht (ebenfalls mit bis zu etwa 48 Stunden Verzögerung).
      </p>
      <p>
        <strong>Sitzung:</strong> Nach dem Login wird eine Sitzung angelegt (Sitzungskennung, Benutzername bzw. Kennung
        des Zugangslinks, Rolle, Zeitstempel). Sie endet beim Abmelden oder nach 2 Stunden ohne Aktivität.
        Abgelaufene Sitzungen werden automatisch gelöscht, technisch bedingt mit einer Verzögerung von bis zu etwa 48
        Stunden.
      </p>
      <p>
        <strong>Tageslimit:</strong> Für die Funktion „Tiefenanalyse“ wird pro Konto bzw. Zugangslink gezählt, wie oft
        sie am Tag genutzt wurde. Der Zähler wird nach 2 Tagen gelöscht. Die Tiefenanalyse selbst verarbeitet nur die
        Kennung des Wertpapiers (ISIN), keine personenbezogenen Daten.
      </p>
      <p>
        Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte Interesse besteht darin, den Zugang bereitzustellen
        und die App vor Missbrauch zu schützen.
      </p>

      <h2>6. Cookies</h2>
      <p>Die App setzt nur zwei technisch notwendige Cookies:</p>
      <ul>
        <li>
          <strong>JSESSIONID:</strong> hält Sie nach dem Login angemeldet. Er wird beim Schließen des Browsers gelöscht
          und gilt serverseitig höchstens 2 Stunden ohne Aktivität. Er ist für Skripte nicht lesbar (HttpOnly).
        </li>
        <li>
          <strong>XSRF-TOKEN:</strong> schützt vor gefälschten Anfragen (CSRF). Er wird beim Schließen des Browsers
          gelöscht. Die App muss ihn lesen können, um ihn bei Änderungen mitzusenden.
        </li>
      </ul>
      <p>
        Beide Cookies werden nur über verschlüsselte Verbindungen übertragen (Secure) und bei Aufrufen, die von anderen
        Websites ausgehen, nicht mitgesendet (SameSite=Strict). Es gibt keine Cookies von Dritten und keine Cookies für
        Statistik oder Werbung. Deshalb ist keine Einwilligung nötig.
      </p>
      <p>Rechtsgrundlage: § 25 Abs. 2 Nr. 2 TDDDG sowie Art. 6 Abs. 1 lit. f DSGVO.</p>

      <h2>7. Datensicherung</h2>
      <p>
        Die Datenbank wird von AWS fortlaufend gesichert, damit Daten bei Fehlern wiederhergestellt werden können. Diese
        Sicherungen können die oben genannten Daten enthalten, auch nachdem sie in der App gelöscht wurden. Sie werden
        nur zur Wiederherstellung genutzt und nach 35 Tagen automatisch gelöscht.
      </p>

      <h2>8. Übermittlung in Drittländer</h2>
      <p>
        Amazon CloudFront beantwortet Anfragen in der Regel über einen Standort in der Nähe des Nutzers. Die App ist so
        eingestellt, dass CloudFront dafür vorrangig Standorte in Europa, den USA, Kanada und Israel verwendet; nach
        Angaben von AWS können Anfragen gelegentlich auch über andere Standorte beantwortet werden. Je nach Standort
        und Netz können Daten, insbesondere die IP-Adresse, dabei auch außerhalb der EU verarbeitet werden, vor allem in
        den USA. Die Einstellung betrifft nur die Auslieferung; sie beschränkt nicht jede Verarbeitung durch AWS auf
        diese Regionen. Da AWS zu einem Konzern mit Sitz in den USA gehört, kann eine Verarbeitung oder ein Zugriff aus
        Drittländern, insbesondere den USA, nicht vollständig ausgeschlossen werden.
      </p>
      <p>
        Für Übermittlungen in die USA beruft sich AWS nach eigenen Angaben auf die Zertifizierung nach dem EU-US Data
        Privacy Framework (Angemessenheitsbeschluss der EU-Kommission). Zusätzlich enthält der
        Auftragsverarbeitungsvertrag von AWS nach dessen Angaben die Standardvertragsklauseln der EU-Kommission (Art. 46
        DSGVO).
      </p>

      <h2>9. Empfänger</h2>
      <p>
        Personenbezogene Daten werden im Rahmen des Betriebs der App durch Amazon Web Services (AWS) als
        Auftragsverarbeiter verarbeitet. Bei einer Kontaktaufnahme per E-Mail werden die hierfür erforderlichen Daten
        außerdem durch den E-Mail-Anbieter des Verantwortlichen verarbeitet (Abschnitt 10). Weitere Empfänger gibt es
        nicht.
      </p>
      <p>
        Die App ruft im Betrieb keine externen Schnittstellen auf, beispielsweise von Finanzdaten- oder KI-Diensten.
        Unternehmensdaten werden vorab eingepflegt. Es findet keine automatisierte Entscheidungsfindung und kein
        Profiling statt.
      </p>

      <h2>10. Kontakt per E-Mail</h2>
      <p>
        Wenn Sie per E-Mail Kontakt aufnehmen, werden Ihre E-Mail-Adresse und Ihre Nachricht zur Bearbeitung Ihres
        Anliegens verwendet. Die Daten werden gelöscht, sobald sie für diesen Zweck nicht mehr benötigt werden und keine
        gesetzlichen Aufbewahrungspflichten entgegenstehen. Die E-Mails werden beim E-Mail-Anbieter des Verantwortlichen
        gespeichert.
      </p>
      <p>
        Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO. Das berechtigte Interesse besteht in der Bearbeitung und
        Beantwortung von Anfragen.
      </p>

      <h2>11. Externe Links</h2>
      <p>
        Die App enthält einen Link zum Quellcode auf GitHub. Erst wenn Sie ihn anklicken, verlassen Sie die App. Ab dann
        gilt die Datenschutzerklärung von GitHub.
      </p>

      <h2>12. Sicherheit</h2>
      <p>
        Die App ist nur verschlüsselt über HTTPS (TLS) erreichbar. Die Daten werden bei AWS verschlüsselt gespeichert.
        Der Zugriff auf Datenbank und Protokolle ist technisch auf das Nötigste beschränkt.
      </p>

      <h2>13. Ihre Rechte</h2>
      <p>Sie haben nach der DSGVO, jeweils unter den dort genannten Voraussetzungen, das Recht auf:</p>
      <ul>
        <li>Auskunft über Ihre gespeicherten Daten (Art. 15)</li>
        <li>Berichtigung unrichtiger Daten (Art. 16)</li>
        <li>Löschung (Art. 17)</li>
        <li>Einschränkung der Verarbeitung (Art. 18)</li>
        <li>Datenübertragbarkeit (Art. 20)</li>
      </ul>
      <p>
        <strong>Widerspruchsrecht (Art. 21 DSGVO):</strong> Sie können der Verarbeitung Ihrer Daten, die auf Art. 6 Abs.
        1 lit. f DSGVO beruht, aus Gründen, die sich aus Ihrer besonderen Situation ergeben, jederzeit widersprechen.
      </p>
      <p>Für alle Anliegen genügt eine E-Mail an die oben genannte Adresse.</p>
      <p>
        <strong>Beschwerderecht:</strong> Sie können sich bei einer Datenschutz-Aufsichtsbehörde beschweren (Art. 77
        DSGVO). Zuständig für den Verantwortlichen ist der Thüringer Landesbeauftragte für den Datenschutz und die
        Informationsfreiheit (TLfDI).
      </p>

      <h2>14. Änderungen</h2>
      <p>
        Diese Datenschutzerklärung wird angepasst, wenn sich die App oder die Datenverarbeitung ändert. Es gilt die
        jeweils hier veröffentlichte Fassung.
      </p>
    </>
  )
}

function EnglishText() {
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>As of: December 2026</p>
      <p>
        <em>
          This English version is provided for information only. Only the German version (Datenschutzerklärung) is
          legally binding.
        </em>
      </p>

      <h2>1. Controller</h2>
      <p>
        {OPERATOR.name}
        <br />
        {OPERATOR.street}
        <br />
        {OPERATOR.city}
        <br />
        Germany
      </p>
      <p>
        Email: <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
      </p>
      <p>No data protection officer has been appointed, as there is no legal obligation to do so.</p>

      <h2>2. About this app</h2>
      <p>
        Value Screener is a private, non-commercial project, a web app for stock research. Its content is only visible
        after logging in. There is no public registration: access (user accounts and personal access links) is granted
        exclusively by the controller.
      </p>
      <p>
        There is no tracking, no analytics, no advertising and no newsletter. The app does not embed any third-party
        content, i.e. no fonts, scripts, videos, maps or social media plugins. All parts of the page are loaded from the
        app itself.
      </p>

      <h2>3. Hosting with Amazon Web Services (AWS)</h2>
      <p>
        The controller operates the app on infrastructure provided by Amazon Web Services. The hosting provider is
        Amazon Web Services EMEA SARL, 38 Avenue John F. Kennedy, L-1855 Luxembourg ("AWS"). The database, server
        functions and application logs are located in the AWS region Frankfurt am Main (eu-central-1).
      </p>
      <p>
        For fast and secure delivery, the app uses the content delivery network Amazon CloudFront. Requests may also be
        routed through servers outside the EU, in particular in the USA (see section 8).
      </p>
      <p>
        AWS processes the data as a processor under Art. 28 GDPR. This is based on the AWS data processing agreement
        (AWS GDPR Data Processing Addendum), which according to AWS is part of the AWS service terms.
      </p>
      <p>Legal basis: Art. 6(1)(f) GDPR. The legitimate interest is the secure and reliable operation of the app.</p>

      <h2>4. Accessing the app</h2>
      <p>
        With every request, AWS necessarily processes your IP address, date and time, the requested address and
        information about your browser in order to deliver the request and to secure the service technically, for
        example against denial-of-service attacks. The controller has not switched on any access logs of page views,
        neither for CloudFront nor for the app's interface (API Gateway). The app itself logs only login attempts
        (including via access links, section 5) and its own error messages without IP addresses; both logs are deleted
        automatically after 14 days, for technical reasons with a delay of up to about 3 days.
      </p>
      <p>Legal basis: Art. 6(1)(f) GDPR, based on the legitimate interest in providing the app.</p>

      <h2>5. Login, user account and session</h2>
      <p>
        <strong>User account:</strong> Logging in uses a username assigned by the controller. Passwords are stored
        only as an irreversible hash (BCrypt). Username and password hash remain stored as long as the access exists.
        The controller deletes them as soon as the access is no longer needed or you request deletion by email.
      </p>
      <p>
        <strong>Access link:</strong> Instead of a username and password, you can log in with a personal link issued by
        the controller. Only an irreversible hash of the link, a label (not a person's name), the time of creation, the
        expiry date (at most 90 days) and the time of last use are stored. A revoked link is deleted at once, an expired
        one automatically, for technical reasons with a delay of up to about 48 hours. Each use logs the IP address,
        the time and the result, and for a valid link also its identifier; this log is handled like the login log.
      </p>
      <p>
        <strong>Provision of data:</strong> You are not obliged to provide any data. Without a username and password or
        a personal access link, however, you cannot log in and therefore cannot use the app.
      </p>
      <p>
        <strong>Login log:</strong> For every login attempt, the entered username, the IP address, the time and the
        result (success or reason for failure) are logged. The password is never logged. The log serves to detect
        attacks and is deleted automatically after 14 days, for technical reasons with a delay of up to about 3 days.
      </p>
      <p>
        <strong>Protection against password guessing:</strong> Too many login attempts from one IP address or too many
        failed attempts for one account lead to a short lock. For this purpose, the number of attempts is stored per IP
        address; this information is no longer used after about one hour and is then deleted automatically, for
        technical reasons with a delay of up to about 48 hours. For each existing account, the number of failed
        attempts is stored (without IP address). This counter is deleted on the next successful login; after a lock it
        is deleted automatically once the lock has ended (also with a delay of up to about 48 hours).
      </p>
      <p>
        <strong>Session:</strong> After login, a session is created (session ID, username or access link identifier,
        role, timestamps). It ends when you log out or after 2 hours of inactivity. Expired sessions are deleted
        automatically, for technical reasons with a delay of up to about 48 hours.
      </p>
      <p>
        <strong>Daily limit:</strong> For the "deep analysis" feature, the number of uses per day is counted per
        account or access link. The counter is deleted after 2 days. The deep analysis itself processes only the
        security identifier (ISIN), no personal data.
      </p>
      <p>
        Legal basis: Art. 6(1)(f) GDPR. The legitimate interest is providing access and protecting the app against
        misuse.
      </p>

      <h2>6. Cookies</h2>
      <p>The app sets only two strictly necessary cookies:</p>
      <ul>
        <li>
          <strong>JSESSIONID:</strong> keeps you logged in after login. It is deleted when you close the browser and is
          valid on the server for at most 2 hours of inactivity. It cannot be read by scripts (HttpOnly).
        </li>
        <li>
          <strong>XSRF-TOKEN:</strong> protects against forged requests (CSRF). It is deleted when you close the
          browser. The app must be able to read it in order to send it along with changes.
        </li>
      </ul>
      <p>
        Both cookies are transmitted only over encrypted connections (Secure) and are not sent with requests that
        originate from other websites (SameSite=Strict). There are no third-party cookies and no cookies for
        statistics or advertising. Therefore no consent is required.
      </p>
      <p>
        Legal basis: Section 25(2) no. 2 TDDDG (German Telecommunications Digital Services Data Protection Act) and Art.
        6(1)(f) GDPR.
      </p>

      <h2>7. Backups</h2>
      <p>
        AWS continuously backs up the database so that data can be restored in case of errors. These backups may
        contain the data mentioned above, even after it has been deleted in the app. They are used only for restoring
        data and are deleted automatically after 35 days.
      </p>

      <h2>8. Transfers to third countries</h2>
      <p>
        Amazon CloudFront usually answers requests from a location close to the user. The app is configured so that
        CloudFront primarily uses locations in Europe, the USA, Canada and Israel for this; according to AWS, requests
        may occasionally also be answered from other locations. Depending on location and network,
        data, in particular the IP address, may therefore also be processed outside the EU, mainly in the USA. This
        setting only concerns delivery; it does not limit all processing by AWS to these regions. As AWS belongs to a
        group based in the USA, processing in or access from third countries, in particular the USA, cannot be entirely
        ruled out.
      </p>
      <p>
        For transfers to the USA, AWS states that it relies on certification under the EU-US Data Privacy Framework
        (adequacy decision of the European Commission). In addition, according to AWS, its data processing agreement
        contains the European Commission's standard contractual clauses (Art. 46 GDPR).
      </p>

      <h2>9. Recipients</h2>
      <p>
        In the course of operating the app, personal data is processed by Amazon Web Services (AWS) as processor. If
        you contact us by email, the data required for this is also processed by the controller's email provider
        (section 10). There are no other recipients.
      </p>
      <p>
        During operation, the app does not call any external interfaces, for example of financial data or AI services.
        Company data is entered in advance. There is no automated decision-making and no profiling.
      </p>

      <h2>10. Contact by email</h2>
      <p>
        If you contact us by email, your email address and your message are used to handle your request. The data is
        deleted as soon as it is no longer needed for this purpose and no statutory retention obligations prevent
        deletion. The emails are stored with the controller's email provider.
      </p>
      <p>
        Legal basis: Art. 6(1)(f) GDPR. The legitimate interest is handling and answering requests.
      </p>

      <h2>11. External links</h2>
      <p>
        The app contains a link to the source code on GitHub. Only when you click it do you leave the app. From then on,
        GitHub's privacy policy applies.
      </p>

      <h2>12. Security</h2>
      <p>
        The app can only be accessed encrypted via HTTPS (TLS). Data is stored encrypted at AWS. Access to the database
        and logs is technically restricted to what is necessary.
      </p>

      <h2>13. Your rights</h2>
      <p>Under the GDPR, subject to the conditions set out there, you have the right to:</p>
      <ul>
        <li>access to your stored data (Art. 15)</li>
        <li>rectification of inaccurate data (Art. 16)</li>
        <li>erasure (Art. 17)</li>
        <li>restriction of processing (Art. 18)</li>
        <li>data portability (Art. 20)</li>
      </ul>
      <p>
        <strong>Right to object (Art. 21 GDPR):</strong> You may object at any time, on grounds relating to your
        particular situation, to the processing of your data based on Art. 6(1)(f) GDPR.
      </p>
      <p>For all requests, an email to the address above is sufficient.</p>
      <p>
        <strong>Right to lodge a complaint:</strong> You may lodge a complaint with a data protection supervisory
        authority (Art. 77 GDPR). The authority responsible for the controller is the Thuringian State Commissioner for
        Data Protection and Freedom of Information (TLfDI).
      </p>

      <h2>14. Changes</h2>
      <p>
        This privacy policy is updated when the app or the data processing changes. The version published here applies.
      </p>
    </>
  )
}
