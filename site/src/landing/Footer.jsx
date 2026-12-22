import { REPO, inEnglish } from "../data/content.js";
import { useT } from "../i18n.jsx";

export default function Footer() {
  const t = useT();
  return (
    <footer>
      <p><a href="#telecharger">{t("Download", "Télécharger")}</a><a href={REPO}>{t("Source code", "Code source")}</a><a href={`${REPO}/blob/main/${t(inEnglish("docs/installation-vm.md"), "docs/installation-vm.md")}`}>{t("Install guide", "Guide d’installation")}</a><a href={`${REPO}/issues`}>{t("Report a problem", "Signaler un problème")}</a></p>
      <p>
        {t("Code licensed under GPL-3.0-only. Third-party software and artwork keep their own licenses. Independent project, not affiliated with Apple or Kali Linux. Recovery is shown with sample data.",
          "Code sous licence GPL-3.0-only. Les logiciels et visuels tiers gardent leurs licences. Projet indépendant, sans lien avec Apple ni avec Kali Linux. Recovery est montré avec des données d’exemple.")}
      </p>
    </footer>
  );
}
