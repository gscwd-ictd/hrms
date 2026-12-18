import React, { useEffect, useMemo, useState } from 'react'
import { Can } from 'casl/Can'
import { Navigate, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchApplicantPds,
  fetchApplicantWes,
  fetchJobDescription,
  fetchPositionDuties,
  fetchPositionQualificationStandards,
  fetchCompetencyProficiencyLevels,
} from 'store/actions'
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  CardTitle,
  Col,
  Container,
  ListGroup,
  ListGroupItem,
  Row,
  Spinner,
} from 'reactstrap'
import classnames from 'classnames'
import { isEmpty } from 'lodash'
import Breadcrumb from 'components/Common/Breadcrumb'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import PositionDescriptionView from 'components/PositionDescription/Applicant'
import ApplicantPersonalDataSheetPdf from 'pages/PdfCreator/ApplicantPersonalDataSheet'
import ApplicantWorkExperienceSheetPdf from 'pages/PdfCreator/ApplicantWorkExperienceSheet'
import {
  getApplicantDocuments,
  getApplicantDocumentFile,
} from 'helpers/backend_helper'

/**
 * The requirements of the publication, in its order. "file" = uploaded in the Job Portal (external applicants),
 * "pds" / "wes" = filled in online. compare = the qualification standards HR checks it against.
 */
const REQUIREMENTS = [
  {
    key: 'application_letter',
    n: 1,
    label: 'Application letter',
    kind: 'file',
    compare: [],
  },
  {
    key: 'pds',
    n: 2,
    label: 'Personal Data Sheet (with photo)',
    kind: 'pds',
    compare: ['education', 'eligibility', 'training', 'experience'],
  },
  {
    key: 'wes',
    n: 3,
    label: 'Work Experience Sheet',
    kind: 'wes',
    compare: ['experience'],
  },
  {
    key: 'diploma_tor',
    n: 4,
    label: 'Diploma / Transcript of Records',
    kind: 'file',
    compare: ['education'],
  },
  {
    key: 'eligibility',
    n: 5,
    label: 'PRC license / CSC eligibility',
    kind: 'file',
    compare: ['eligibility'],
  },
  {
    key: 'employment_certificate',
    n: 6,
    label: 'Certificate from previous employment',
    kind: 'file',
    optional: true,
    compare: ['experience'],
  },
  {
    key: 'training_certificate',
    n: 7,
    label: 'Certificate of training',
    kind: 'file',
    optional: true,
    compare: ['training'],
  },
]

const QS_ROWS = [
  { key: 'education', label: 'Education', icon: 'bx-book-open' },
  { key: 'experience', label: 'Experience', icon: 'bx-briefcase' },
  { key: 'training', label: 'Training', icon: 'bx-chalkboard' },
  { key: 'eligibility', label: 'Eligibility', icon: 'bx-id-card' },
]

const blobToDataUrl = blob =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })

const fullName = p =>
  isEmpty(p)
    ? ''
    : [
        p.firstName,
        p.middleName && p.middleName !== 'N/A' ? `${p.middleName[0]}.` : '',
        p.lastName,
        p.nameExtension && p.nameExtension !== 'N/A' ? p.nameExtension : '',
      ]
        .filter(Boolean)
        .join(' ')

/** Applicant requirements: each requirement next to the position's qualification standards */
const ApplicantPds = () => {
  const dispatch = useDispatch()
  const { applicantId, postingApplicantId, isInternal, positionIds } =
    useParams()
  const internal = isInternal === 'internal'

  const [selected, setSelected] = useState(
    internal ? 'pds' : 'application_letter'
  )
  const [documents, setDocuments] = useState(null)
  const [documentsError, setDocumentsError] = useState(null)
  const [fileUrl, setFileUrl] = useState(null) // blob URL of the selected file
  const [opening, setOpening] = useState(false)
  const [photo, setPhoto] = useState(null) // data URL for PDS page 4

  const {
    errorApplicantPds,
    errorApplicantWes,
    personalInfo,
    jobDescription,
    positionQs,
  } = useSelector(state => ({
    errorApplicantPds: state.applicants.error.errorApplicant,
    errorApplicantWes: state.applicants.error.errorApplicantWes,
    personalInfo: state.applicants.pds.personalInfo,
    jobDescription: state.jobDescription.response.get,
    positionQs: state.qualificationStandards.position.get,
  }))

  useEffect(() => {
    dispatch(fetchApplicantPds(applicantId, isInternal))
    dispatch(fetchApplicantWes(postingApplicantId, isInternal))
  }, [dispatch])

  useEffect(() => {
    if (!isEmpty(positionIds)) {
      const firstPositionId = positionIds.split(',')[0]
      dispatch(fetchJobDescription(firstPositionId))
      dispatch(fetchPositionDuties(firstPositionId))
      dispatch(fetchPositionQualificationStandards(firstPositionId))
      dispatch(fetchCompetencyProficiencyLevels(firstPositionId))
    }
  }, [positionIds])

  // documents uploaded in the Job Portal, and the photo for the PDS
  useEffect(() => {
    if (!postingApplicantId) return
    getApplicantDocuments(postingApplicantId)
      .then(async data => {
        setDocuments(data)
        const photoDoc = (data.documents || []).find(
          d => d.type === 'passport_photo' && d.file
        )
        if (photoDoc)
          setPhoto(
            await blobToDataUrl(
              await getApplicantDocumentFile(photoDoc.file.id)
            )
          )
      })
      .catch(e =>
        setDocumentsError(
          e?.response?.data?.message || 'Could not load the documents.'
        )
      )
  }, [postingApplicantId])

  const docOf = key => (documents?.documents || []).find(d => d.type === key)
  const requirement = REQUIREMENTS.find(r => r.key === selected)
  const selectedDoc = requirement?.kind === 'file' ? docOf(selected) : null

  // open the selected file (fetched with the session, shown from a blob URL)
  useEffect(() => {
    setFileUrl(null)
    if (!selectedDoc?.file) return
    let url = null
    let cancelled = false
    setOpening(true)
    getApplicantDocumentFile(selectedDoc.file.id)
      .then(blob => {
        url = URL.createObjectURL(blob)
        if (!cancelled) setFileUrl(url)
      })
      .catch(() => setDocumentsError('Could not open the file.'))
      .finally(() => !cancelled && setOpening(false))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [selected, selectedDoc?.file?.id])

  const statusOf = r => {
    if (r.kind === 'pds')
      return internal || photo
        ? { color: 'success', text: 'Online' }
        : { color: 'warning', text: 'No photo' }
    if (r.kind === 'wes') return { color: 'success', text: 'Online' }
    if (internal) return { color: 'secondary', text: 'Hard copy' }
    if (!documents) return { color: 'light', text: '...' }
    if (docOf(r.key)?.file) return { color: 'success', text: 'Submitted' }
    return r.optional
      ? { color: 'secondary', text: 'None' }
      : { color: 'danger', text: 'Missing' }
  }

  const missing = useMemo(
    () =>
      internal || !documents
        ? 0
        : REQUIREMENTS.filter(
            r => r.kind === 'file' && !r.optional && !docOf(r.key)?.file
          ).length + (photo ? 0 : 1),
    [documents, photo, internal]
  )

  const highlight = requirement?.compare || []

  const viewer = () => {
    if (selected === 'position') return <PositionDescriptionView />
    if (requirement.kind === 'pds')
      return <ApplicantPersonalDataSheetPdf embedded photo={photo} />
    if (requirement.kind === 'wes')
      return <ApplicantWorkExperienceSheetPdf embedded />
    if (internal)
      return (
        <Alert color="info" className="mb-0">
          Internal applicant: documents are not uploaded through the Job Portal.
          Check the hard copies submitted to HR.
        </Alert>
      )
    if (documentsError) return <Alert color="danger">{documentsError}</Alert>
    if (!documents || opening)
      return (
        <div className="text-center p-5">
          <Spinner size="sm" /> Opening...
        </div>
      )
    if (!selectedDoc?.file)
      return (
        <div className="text-center text-muted p-5 border rounded">
          <i className="bx bx-file-blank font-size-24 d-block mb-2"></i>
          {requirement.optional
            ? 'The applicant did not submit this (if applicable).'
            : 'Not submitted.'}
        </div>
      )
    if (!fileUrl) return null
    return selectedDoc.file.mimeType === 'application/pdf' ? (
      <iframe
        title={requirement.label}
        src={fileUrl}
        style={{ width: '100%', height: 800, border: 0 }}
      />
    ) : (
      <div className="text-center">
        <img
          alt={requirement.label}
          src={fileUrl}
          style={{ maxWidth: '100%', maxHeight: 800 }}
        />
      </div>
    )
  }

  return (
    <React.Fragment>
      <Can I="access" this="Personnel_selection">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumb breadcrumbItem="Applicant Requirements" />

            {errorApplicantPds ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorApplicantPds}
              />
            ) : null}
            {errorApplicantWes ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorApplicantWes}
              />
            ) : null}

            {/* Applicant and position */}
            <Card>
              <CardBody className="d-flex flex-wrap align-items-center gap-3">
                {photo ? (
                  <img
                    src={photo}
                    alt="Applicant"
                    className="rounded border"
                    style={{ width: 56, height: 72, objectFit: 'cover' }}
                  />
                ) : (
                  <div className="avatar-sm">
                    <span className="avatar-title rounded-circle bg-soft bg-primary text-primary font-size-20">
                      <i className="bx bx-user"></i>
                    </span>
                  </div>
                )}
                <div className="flex-grow-1">
                  <h4 className="mb-1">{fullName(personalInfo) || '...'}</h4>
                  <div className="text-muted">
                    Applying for{' '}
                    <strong>{jobDescription?.positionTitle || '...'}</strong>
                    {jobDescription?.salary?.salaryGrade
                      ? ` · SG ${jobDescription.salary.salaryGrade}`
                      : ''}
                  </div>
                </div>
                <Badge
                  color={internal ? 'info' : 'primary'}
                  className="font-size-12 text-capitalize"
                >
                  {isInternal}
                </Badge>
                {!internal && documents ? (
                  <Badge
                    color={missing ? 'danger' : 'success'}
                    className="font-size-12"
                  >
                    {missing
                      ? `${missing} required missing`
                      : 'All required submitted'}
                  </Badge>
                ) : null}
              </CardBody>
            </Card>

            <Row>
              {/* Requirements */}
              <Col xl={3} lg={4}>
                <Card>
                  <CardBody>
                    <CardTitle className="mb-3">Requirements</CardTitle>
                    <ListGroup>
                      {REQUIREMENTS.map(r => {
                        const st = statusOf(r)
                        return (
                          <ListGroupItem
                            key={r.key}
                            tag="button"
                            action
                            active={selected === r.key}
                            onClick={() => setSelected(r.key)}
                            className="d-flex align-items-start gap-2 text-start"
                          >
                            <span
                              className={classnames(
                                'badge rounded-pill mt-1',
                                selected === r.key
                                  ? 'bg-light text-primary'
                                  : 'bg-soft bg-primary text-primary'
                              )}
                            >
                              {r.n}
                            </span>
                            <span className="flex-grow-1">
                              {r.label}
                              {r.optional ? (
                                <small className="d-block opacity-75">
                                  if applicable
                                </small>
                              ) : null}
                            </span>
                            <Badge
                              color={st.color}
                              className="font-size-11 mt-1"
                            >
                              {st.text}
                            </Badge>
                          </ListGroupItem>
                        )
                      })}
                      <ListGroupItem
                        tag="button"
                        action
                        active={selected === 'position'}
                        onClick={() => setSelected('position')}
                        className="d-flex align-items-center gap-2 text-start"
                      >
                        <i className="bx bx-detail font-size-16"></i>
                        Full position description
                      </ListGroupItem>
                    </ListGroup>
                    {documents?.generalManager ? (
                      <p className="text-muted small mt-3 mb-0">
                        Application letter should be addressed to{' '}
                        <strong>{documents.generalManager.name}</strong>,{' '}
                        {documents.generalManager.position}.
                      </p>
                    ) : null}
                  </CardBody>
                </Card>
              </Col>

              {/* Selected requirement */}
              <Col xl={6} lg={8}>
                <Card>
                  <CardBody>
                    <div className="d-flex align-items-center gap-2 mb-3">
                      <CardTitle className="mb-0 flex-grow-1">
                        {selected === 'position'
                          ? 'Position description'
                          : `${requirement.n}. ${requirement.label}`}
                      </CardTitle>
                      {fileUrl && selectedDoc?.file ? (
                        <>
                          <span
                            className="text-muted small text-truncate"
                            style={{ maxWidth: 220 }}
                          >
                            {selectedDoc.file.originalName}
                          </span>
                          <Button
                            size="sm"
                            color="light"
                            title="Open in a new tab"
                            onClick={() => window.open(fileUrl, '_blank')}
                          >
                            <i className="bx bx-link-external"></i>
                          </Button>
                        </>
                      ) : null}
                    </div>
                    {viewer()}
                  </CardBody>
                </Card>
              </Col>

              {/* Compare with the position */}
              <Col xl={3}>
                <Card style={{ position: 'sticky', top: 90 }}>
                  <CardBody>
                    <CardTitle className="mb-1">
                      Qualification Standards
                    </CardTitle>
                    <p className="text-muted small mb-3">
                      {jobDescription?.positionTitle || 'Position'}: compare the
                      highlighted standard with the requirement you are viewing.
                    </p>
                    {QS_ROWS.map(q => {
                      const on = highlight.includes(q.key)
                      return (
                        <div
                          key={q.key}
                          className={classnames(
                            'border rounded p-2 mb-2',
                            on ? 'border-primary bg-soft bg-primary' : ''
                          )}
                        >
                          <div
                            className={classnames(
                              'font-size-12 fw-semibold mb-1',
                              on ? 'text-primary' : 'text-muted'
                            )}
                          >
                            <i className={`bx ${q.icon} me-1`}></i>
                            {q.label}
                          </div>
                          <div className="font-size-13 text-body">
                            {(positionQs && positionQs[q.key]) || 'N/A'}
                          </div>
                        </div>
                      )
                    })}
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Personnel_selection">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

export default ApplicantPds
