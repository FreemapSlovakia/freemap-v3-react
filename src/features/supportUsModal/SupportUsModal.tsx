import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import { useBecomePremium } from '@features/premium/hooks/useBecomePremium.js';
import { usePremiumMessages } from '@features/premium/translations/usePremiumMessages.js';
import {
  FmDismissButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { ShowModalLink } from '@shared/components/ShowModalLink.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import type { ReactElement } from 'react';
import { Alert, Button, Form } from 'react-bootstrap';
import { FaGem, FaHeart, FaPaypal } from 'react-icons/fa';
import { useDispatch } from 'react-redux';
import { useSupportUsMessages } from './translations/useSupportUsMessages.js';

type Props = { show: boolean };

export default function SupportUsModal({ show }: Props): ReactElement {
  const becomePremium = useBecomePremium();

  const language = useAppSelector((state) => state.l10n.language);

  const lm = useSupportUsMessages();

  const m = useMessages();

  const online = useOnline();

  const prm = usePremiumMessages();

  const dispatch = useDispatch();

  const close = () => {
    dispatch(setActiveModal(null));
  };

  useDocumentTitle(show ? m?.mainMenu.supportUs : undefined);

  return (
    <Modal show={show} onHide={close} scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          <FaHeart color="red" /> <Text k="mainMenu.supportUs" />{' '}
          <FaHeart color="red" />
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <OfflineAlert />

        <Text m={lm} k="explanation" />

        <hr />

        {becomePremium && (
          <Alert variant="warning">
            <span dangerouslySetInnerHTML={{ __html: lm?.alert.line1 ?? '' }} />
            <Button
              onClick={becomePremium}
              disabled={!online}
              className="my-3 mx-auto d-flex"
            >
              <FaGem />
              <Text m={prm} k="becomePremium" />
            </Button>
            <Text m={lm} k="alert.line2" />
          </Alert>
        )}

        <div className="d-flex flex-wrap justify-content-between">
          <div>
            <p>
              <b>
                <Text m={lm} k="account" />
              </b>
              <br /> VÚB 2746389453/0200
            </p>

            <p>
              <b>IBAN</b>
              <br />
              SK33 0200 0000 0027 4638 9453
            </p>

            <Form
              action="https://www.paypal.com/cgi-bin/webscr"
              method="post"
              target="_blank"
              className="mb-3"
            >
              <input name="cmd" value="_s-xclick" type="hidden" />

              <input
                name="hosted_button_id"
                value="DB6Y3ZAB2XCPN"
                type="hidden"
              />

              <Button type="submit" disabled={!online}>
                <FaPaypal />
                <Text m={lm} k="paypal" />
              </Button>
            </Form>
          </div>

          <img
            className="ms-2"
            style={{ width: '14em' }}
            src="/pay_by_square.png"
            alt=""
          />
        </div>

        <hr />

        {language === 'sk' && (
          <>
            <p>
              Podporiť prevádzku Freemapu môžete aj Vašimi{' '}
              <ShowModalLink modal={{ type: 'document', key: 'dvePercenta' }}>
                2 % z dane
              </ShowModalLink>
              . Následne vás, podľa výpisu z daňového úradu, odmeníme predĺžením
              prémiového prístupu o jeden rok.
            </p>

            <hr />
          </>
        )}

        <p>
          <Text m={lm} k="thanks" />
        </p>

        <div className="text-end">
          <Text m={lm} k="team" />{' '}
          <ShowModalLink modal={{ type: 'about' }}>
            OZ Freemap Slovakia
          </ShowModalLink>
        </div>
      </Modal.Body>

      <FmModalFooter>
        <FmDismissButton label={m?.general.close} onClick={close} />
      </FmModalFooter>
    </Modal>
  );
}
