import { useDocumentTitle } from '@app/hooks/useDocumentTitle.js';
import { setActiveModal } from '@app/store/actions.js';
import { ManualHeaderButton } from '@features/documents/components/ManualHeaderButton.js';
import { useMessages } from '@features/l10n/l10nInjector.js';
import { Text } from '@features/l10n/Text.js';
import {
  FmDismissButton,
  FmModalFooter,
} from '@shared/components/FmModalFooter.js';
import { Modal } from '@shared/components/Modal.js';
import clsx from 'clsx';
import type { ReactElement } from 'react';
import { useDropzone } from 'react-dropzone';
import { FaUpload } from 'react-icons/fa';
import { MdShapeLine } from 'react-icons/md';
import { useDispatch } from 'react-redux';
import { useLoadDataFiles } from '../hooks/useLoadDataFiles.js';
import { useDataViewerMessages } from '../translations/useDataViewerMessages.js';

// Picker filter shown to the user; the actual validation lives in the dropzone
// `accept` prop (matched by these same extensions).
const TRACK_FILE_EXTENSIONS = '.gpx,.kml,.kmz,.tcx,.geojson,.json,.zip';

type Props = { show: boolean };

export default function DataViewerUploadModal({ show }: Props): ReactElement {
  const m = useMessages();

  const tvm = useDataViewerMessages();

  useDocumentTitle(show ? tvm?.uploadModal.title : undefined);

  const dispatch = useDispatch();

  const close = () => {
    dispatch(setActiveModal(null));
  };

  const loadTrackFiles = useLoadDataFiles();

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: loadTrackFiles,
    // Validates dropped/picked files (matched by the extensions below). The
    // file-picker's type labels come from the input's `accept` *attribute*,
    // which we override to extensions only (see the <input>) — browsers render
    // a clean `*.ext` per entry instead of the raw MIME string they show for
    // types they recognize (e.g. KML, GeoJSON).
    accept: {
      'application/gpx+xml': ['.gpx'],
      'application/vnd.google-earth.kml+xml': ['.kml'],
      'application/vnd.google-earth.kmz': ['.kmz'],
      'application/vnd.garmin.tcx+xml': ['.tcx'],
      'application/geo+json': ['.geojson'],
      'application/json': ['.json'],
      // Zipped shapefiles.
      'application/zip': ['.zip'],
    },
  });

  return (
    <Modal show={show} onHide={close} scrollable>
      <Modal.Header closeButton>
        <Modal.Title>
          <MdShapeLine /> <FaUpload /> <Text m={tvm} k="uploadModal.title" />
        </Modal.Title>
        <ManualHeaderButton chapter="tracks" />
      </Modal.Header>

      <Modal.Body>
        <div
          {...getRootProps()}
          className={clsx('dropzone', isDragActive && ' dropzone-dropping')}
        >
          {/* Extensions only, so the OS picker shows clean `*.ext` entries
              rather than raw MIME labels; validation still uses the prop. */}
          <input {...getInputProps({ accept: TRACK_FILE_EXTENSIONS })} />

          <Text m={tvm} k="uploadModal.drop" />
        </div>
      </Modal.Body>

      <FmModalFooter>
        <FmDismissButton label={m?.general.cancel} onClick={close} />
      </FmModalFooter>
    </Modal>
  );
}
