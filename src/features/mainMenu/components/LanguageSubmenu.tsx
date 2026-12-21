import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { MenuLabel } from '@shared/components/MenuLabel.js';
import { OnlineOnlyItem } from '@shared/components/OnlineOnlyItem.js';
import { SubmenuHeader } from '@shared/components/SubmenuHeader.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import type { JSX } from 'react';
import { Dropdown } from 'react-bootstrap';
import { IoLanguage } from 'react-icons/io5';
import { MdFeedback } from 'react-icons/md';
import { languageItems } from './languageItems.js';

export function LanguageSubmenu(): JSX.Element {
  const m = useMessages();

  const chosenLanguage = useAppSelector((state) => state.l10n.chosenLanguage);

  const language = useAppSelector((state) => state.l10n.language);

  return (
    <>
      <SubmenuHeader icon={<IoLanguage />} title={m?.mainMenu.language} />

      <Dropdown.Item
        as="button"
        eventKey="lang-"
        active={chosenLanguage === null}
      >
        <MenuLabel>
          <Text k="mainMenu.automaticLanguage" />
        </MenuLabel>
      </Dropdown.Item>

      {languageItems.map(({ code, name, flag }) => (
        <Dropdown.Item
          key={code}
          as="button"
          eventKey={`lang-${code}`}
          active={chosenLanguage === code}
        >
          <span>{flag}</span>
          <MenuLabel>{name}</MenuLabel>
        </Dropdown.Item>
      ))}

      {/* Only Slovak and English are wholly written by people. */}
      {language !== 'sk' && language !== 'en' && (
        <>
          <Dropdown.Divider />

          <OnlineOnlyItem
            eventKey="translation-feedback"
            href="#show=feedback/translation"
          >
            <MdFeedback />
            <MenuLabel>
              <Text k="mainMenu.translationFeedback" />
            </MenuLabel>
          </OnlineOnlyItem>
        </>
      )}
    </>
  );
}
