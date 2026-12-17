import React from 'react'
import PropTypes from 'prop-types'
import { Link } from 'react-router-dom'
import { publicationStatus } from 'constants/publicationStatus'

import { Modal, ModalHeader, ModalBody } from 'reactstrap'
import PublicationModalTitle from 'components/PersonnelSelection/PublicationModalTitle'

const SelectionDocuments = props => {
  const { showSelectionDocuments, handleCloseSelectionDocuments, modalData } =
    props

  // the ranking is final once the General Manager has picked
  const rankingReady = [
    publicationStatus.SETDOE,
    publicationStatus.HIRINGDONE,
    publicationStatus.DOESET,
  ].includes(modalData.postingStatus)

  const documents = [
    {
      title: 'Competency-Based Interview Report',
      desc: 'Interview ratings of each applicant by the HRMPSB members.',
      path: `/competency-based-interview-report-pdf/${modalData.vppId}`,
      ready: true,
    },
    {
      title: 'Summary Report: Ranking of Applicants',
      desc: "Final ranking of the applicants, with the General Manager's selection.",
      notReady: 'Available after the General Manager picks the applicant/s.',
      path: `/summary-ranking-of-applicants-pdf/${modalData.vppId}`,
      ready: rankingReady,
    },
  ]
  return (
    <>
      <Modal
        isOpen={showSelectionDocuments}
        toggle={handleCloseSelectionDocuments}
        size="lg"
        centered
      >
        <ModalHeader toggle={handleCloseSelectionDocuments}>
          <PublicationModalTitle title="Selection Documents" data={modalData} />
        </ModalHeader>

        <ModalBody>
          <p className="text-muted mb-3">
            Reports for this publication open as PDF in a new tab.
          </p>
          <ul className="list-group">
            {documents.map(doc => (
              <li
                key={doc.title}
                className="list-group-item d-flex align-items-center gap-3 py-3"
              >
                <div className="avatar-sm flex-shrink-0">
                  <span
                    className={`avatar-title rounded bg-soft ${
                      doc.ready
                        ? 'bg-danger text-danger'
                        : 'bg-light text-muted'
                    } font-size-24`}
                  >
                    <i className="bx bxs-file-pdf"></i>
                  </span>
                </div>
                <div className="flex-grow-1">
                  <h5 className="font-size-14 mb-1">{doc.title}</h5>
                  <p className="text-muted mb-0 font-size-13">
                    {doc.ready ? doc.desc : doc.notReady}
                  </p>
                </div>
                {doc.ready ? (
                  <Link
                    to={{ pathname: doc.path }}
                    target="_blank"
                    className="btn btn-primary btn-sm"
                  >
                    <i className="bx bx-link-external me-1"></i>Open PDF
                  </Link>
                ) : (
                  <span className="badge bg-light text-muted font-size-12">
                    <i className="bx bx-lock-alt me-1"></i>Not yet available
                  </span>
                )}
              </li>
            ))}
          </ul>
        </ModalBody>
      </Modal>
    </>
  )
}

SelectionDocuments.propTypes = {
  showSelectionDocuments: PropTypes.bool,
  handleCloseSelectionDocuments: PropTypes.func,
  modalData: PropTypes.object,
}

export default SelectionDocuments
