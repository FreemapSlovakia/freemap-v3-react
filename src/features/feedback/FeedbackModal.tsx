import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import type { RootState } from '@app/store/store.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmDismissButton,
  FmFooterButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import { OfflineAlert } from '@shared/components/OfflineAlert.js';
import { useAppSelector } from '@shared/hooks/useAppSelector.js';
import { useDirtyForm } from '@shared/hooks/useDirtyForm.js';
import { useOnline } from '@shared/hooks/useOnline.js';
import {
  type DragEvent,
  type FormEvent,
  type ReactElement,
  useEffect,
  useRef,
  useState,
} from 'react';
import { Alert, Button, CloseButton, Form } from 'react-bootstrap';
import { FaPaperPlane, FaPlus } from 'react-icons/fa';
import { MdFeedback } from 'react-icons/md';
import { useDispatch } from 'react-redux';
import z from 'zod';
import classes from './FeedbackModal.module.css';
import {
  FEEDBACK_PROGRESS_ID,
  type FeedbackKind,
  FeedbackKindSchema,
  feedbackSend,
} from './model/actions.js';
import { useFeedbackMessages } from './translations/useFeedbackMessages.js';

const MAX_IMAGES = 3;

// The API answers a confirmed address itself; any other is asked for.
const hasConfirmedEmail = (state: RootState) =>
  Boolean(state.auth.user?.email && state.auth.user.emailVerified);

// What every browser decodes for `shrinkImage`; HEIC, for one, it may not.
const IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/bmp',
];

const imagesOf = (files: Iterable<File>) =>
  [...files].filter((file) => IMAGE_TYPES.includes(file.type));

type Image = { file: File; url: string };

/** Those of `files` that still fit beside `images`, with their previews. */
const withAdded = (images: Image[], files: File[]): Image[] => [
  ...images,
  ...files.slice(0, MAX_IMAGES - images.length).map((file) => ({
    file,
    url: URL.createObjectURL(file),
  })),
];

type Props = { show: boolean };

export default function FeedbackModal({ show }: Props): ReactElement {
  const m = useMessages();

  const fm = useFeedbackMessages();

  const dispatch = useDispatch();

  const online = useOnline();

  const hasEmail = useAppSelector(hasConfirmedEmail);

  // Preset by whoever opened the form, as the language menu does.
  const presetKind = useAppSelector((state) => {
    const modal = state.main.activeModal;

    return modal?.type === 'feedback' ? modal.kind : undefined;
  });

  const [kind, setKind] = useState<FeedbackKind | undefined>(presetKind);

  const [text, setText] = useState('');

  // An unconfirmed address is offered, to correct or keep.
  const accountEmail = useAppSelector((state) =>
    hasConfirmedEmail(state) ? '' : (state.auth.user?.email ?? ''),
  );

  const [email, setEmail] = useState(accountEmail);

  const [images, setImages] = useState<Image[]>([]);

  const [startedHere, setStartedHere] = useState(false);

  const inProgress = useAppSelector((state) =>
    state.progress.includes(FEEDBACK_PROGRESS_ID),
  );

  const sending = startedHere && inProgress;

  const osmMapHash = useAppSelector(
    ({ map: { lat, lon, zoom } }) =>
      `#map=${Math.min(Math.round(zoom), 19)}/${lat.toFixed(5)}/${lon.toFixed(5)}`,
  );

  useDocumentTitle(show ? m?.mainMenu.feedback : undefined);

  useDirtyForm(text.trim() !== '' || images.length > 0);

  const addImages = (files: File[]) => {
    setImages(withAdded(images, files));
  };

  const removeImage = (image: Image) => {
    URL.revokeObjectURL(image.url);

    setImages(images.filter((i) => i !== image));
  };

  useEffect(() => {
    if (!show) {
      return;
    }

    // Only images are taken over; pasted text goes where the caret is.
    const handlePaste = (e: ClipboardEvent) => {
      const files = imagesOf(e.clipboardData?.files ?? []);

      if (files.length) {
        e.preventDefault();

        setImages(withAdded(images, files));
      }
    };

    document.addEventListener('paste', handlePaste);

    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [show, images]);

  const latestImages = useRef(images);

  useEffect(() => {
    latestImages.current = images;
  });

  useEffect(
    () => () => {
      for (const image of latestImages.current) {
        URL.revokeObjectURL(image.url);
      }
    },
    [],
  );

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const invalidEmail =
    email.trim() !== '' && !z.email().safeParse(email.trim()).success;

  const canSend =
    online &&
    !sending &&
    kind !== undefined &&
    text.trim() !== '' &&
    !invalidEmail;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();

    if (!canSend) {
      return;
    }

    setStartedHere(true);

    dispatch(
      feedbackSend({
        kind,
        text,
        email: hasEmail ? undefined : email,
        images: images.map((image) => image.file),
      }),
    );
  };

  const handleDrop = (e: DragEvent) => {
    // Any dropped file, even one not taken, or the browser opens it instead.
    if (e.dataTransfer.files.length) {
      e.preventDefault();

      addImages(imagesOf(e.dataTransfer.files));
    }
  };

  return (
    <Modal show={show} onHide={close} scrollable>
      <form
        onSubmit={handleSubmit}
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="d-contents"
      >
        <Modal.Header closeButton>
          <Modal.Title>
            <MdFeedback /> <Text k="mainMenu.feedback" />
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>
          <OfflineAlert />

          <p>{fm?.intro}</p>

          <fieldset disabled={sending}>
            <Form.Group className="mb-3" controlId="feedback-kind">
              <Form.Label className="required">{fm?.kind}</Form.Label>

              <Form.Select
                required
                value={kind ?? ''}
                onChange={(e) =>
                  setKind(
                    FeedbackKindSchema.safeParse(e.currentTarget.value).data,
                  )
                }
              >
                <option value="" disabled />

                {FeedbackKindSchema.options.map((value) => (
                  <option key={value} value={value}>
                    {fm?.kinds[value]}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            {kind === 'mapData' && (
              <Alert variant="info">
                <p>{fm?.osmHint}</p>

                <ul className="mb-0">
                  <li>
                    <Alert.Link
                      href={`https://www.openstreetmap.org/edit?editor=id${osmMapHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fm?.osmEdit}
                    </Alert.Link>
                  </li>

                  <li>
                    <Alert.Link
                      href={`https://www.openstreetmap.org/note/new${osmMapHash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {fm?.osmNote}
                    </Alert.Link>
                  </li>
                </ul>
              </Alert>
            )}

            {kind === 'translation' && (
              <Alert variant="info">{fm?.translationHint}</Alert>
            )}

            <Form.Group className="mb-3" controlId="feedback-text">
              <Form.Label className="required">{fm?.description}</Form.Label>

              <Form.Control
                as="textarea"
                rows={5}
                maxLength={8192}
                required
                value={text}
                onChange={(e) => setText(e.currentTarget.value)}
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>{fm?.screenshots}</Form.Label>

              <div className={classes.images}>
                {images.map((image) => (
                  <div key={image.url} className={classes.image}>
                    <img src={image.url} alt="" />

                    <CloseButton
                      className={classes.remove}
                      onClick={() => removeImage(image)}
                    />
                  </div>
                ))}

                {images.length < MAX_IMAGES && (
                  <Button as="label" variant="secondary">
                    <FaPlus /> {fm?.addScreenshot}
                    <input
                      type="file"
                      accept={IMAGE_TYPES.join(',')}
                      multiple
                      hidden
                      onChange={(e) => {
                        addImages(imagesOf(e.currentTarget.files ?? []));

                        e.currentTarget.value = '';
                      }}
                    />
                  </Button>
                )}
              </div>

              <Form.Text>{fm?.screenshotsHint}</Form.Text>
            </Form.Group>

            {!hasEmail && (
              <Form.Group className="mb-3" controlId="feedback-email">
                <Form.Label>{fm?.email}</Form.Label>

                <Form.Control
                  type="email"
                  maxLength={255}
                  isInvalid={invalidEmail}
                  value={email}
                  onChange={(e) => setEmail(e.currentTarget.value)}
                />

                {email.trim() === '' && (
                  <Form.Text className="d-block text-danger">
                    {fm?.noEmailHint}
                  </Form.Text>
                )}
              </Form.Group>
            )}

            <Form.Text>{fm?.attached}</Form.Text>
          </fieldset>
        </Modal.Body>

        <FmModalFooter>
          <FmFooterButton
            type="submit"
            variant="primary"
            icon={<FaPaperPlane />}
            label={fm?.send}
            disabled={!canSend}
          />

          <FmDismissButton label={m?.general.close} onClick={close} />
        </FmModalFooter>
      </form>
    </Modal>
  );
}
