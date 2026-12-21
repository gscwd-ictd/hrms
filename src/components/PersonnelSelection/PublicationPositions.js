import React, { useContext, useEffect, useMemo, useState } from 'react'
import dayjs from 'dayjs'
import { useLocation, useNavigate } from 'react-router-dom'
import PropTypes from 'prop-types'
import { useDispatch, useSelector } from 'react-redux'
import { getApprovedPublicationPositions } from 'store/actions'
import {
  displayPostingStatus,
  publicationStatus,
  publicationStatusGuide,
} from 'constants/publicationStatus'
import { SelectColumnFilter } from 'components/Filters/SelectColumnFilter'
import {
  Row,
  Col,
  Label,
  Input,
  Badge,
  Button,
  Card,
  CardBody,
  Progress,
} from 'reactstrap'
import TablePublications from 'components/Table/TablePublications'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import { isEmpty } from 'lodash'
import { Can, AbilityContext } from 'casl/Can'
import { DateFormatter } from 'functions/DateFormatter'
import classnames from 'classnames'
import {
  OWNERS,
  PIPELINE_STAGES,
  pipelineOf,
} from 'constants/publicationPipeline'

// modal components
import Deadline from 'components/Modal/PersonnelSelection/Deadline'
import ExamScore from 'components/Modal/PersonnelSelection/ExamScore'
import CloseApplicationPSBMemberAssignment from 'components/Modal/PersonnelSelection/CloseApplicationPSBMemberAssignment'
import SendEndorsementToRequestingEntity from 'components/Modal/PersonnelSelection/SendEndorsementToRequestingEntity'
import ViewShortlist from 'components/Modal/PersonnelSelection/ViewShortlist'
import ScheduleExam from 'components/Modal/PersonnelSelection/ScheduleExam'
import ScheduleInterview from 'components/Modal/PersonnelSelection/ScheduleInterview'
import ExamDone from 'components/Modal/PersonnelSelection/ExamDone'
import PsbRating from 'components/Modal/PersonnelSelection/PsbRating'
import SendPsbSummaryToAppointingAuth from 'components/Modal/Confirmation/SendPsbSummaryToAppointingAuth'
import ViewSelectedByAppointingAuth from 'components/Modal/PersonnelSelection/ViewSelectedByAppointingAuth'
import SelectionDocuments from 'components/Modal/PersonnelSelection/SelectionDocuments'
import SetAppointmentEffectivity from 'components/Modal/PersonnelSelection/SetAppointmentEffectivity'
import PublicationSummary from 'components/Modal/PersonnelSelection/PublicationSummary/index'

// style
import 'styles/custom_gscwd/components/table.scss'

const PublicationPositions = () => {
  const dispatch = useDispatch()
  const location = useLocation()
  const navigate = useNavigate()
  const ability = useContext(AbilityContext)
  const psbChairman = ability ? ability.can('access', 'Psb_chairman') : false

  const [yearFilter, setYearFilter] = useState(dayjs().year())
  const [debouncedYearFilter, setDebouncedYearFilter] = useState(dayjs().year())
  // next year down to 2020 (publications can be prepared ahead)
  const yearOptions = Array.from(
    { length: dayjs().year() + 1 - 2020 + 1 },
    (_, i) => dayjs().year() + 1 - i
  )

  // Redux state of list of prf that was approved
  const { publicationPositions, loadingPubPos, errorPubPos } = useSelector(
    state => ({
      publicationPositions: state.positionRequest.publicationPositions,
      loadingPubPos: state.positionRequest.loading.loadingPublicationPositions,
      errorPubPos: state.positionRequest.error.errorPublicationPositions,
    })
  )

  // Redux state for patch on swap of psb member
  const { patchSwapPsbMember, errorPatchSwapPsbMember } = useSelector(
    state => ({
      patchSwapPsbMember:
        state.personnelSelectionBoard.response.patchSwapPsbMember,
      errorPatchSwapPsbMember:
        state.personnelSelectionBoard.error.errorPatchSwapPsbMember,
    })
  )

  // Redux state for to be selected applciants by appointing authority
  // const {
  //   selectedApplicantsByAppAuth,
  //   loadingSelectedByAppointingAuth,
  //   errorSelectedByAppointingAuth,
  // } = useSelector(state => ({
  //   selectedApplicantsByAppAuth:
  //     state.personnelSelectionBoard.response.selectedByAppointingAuth,
  //   loadingSelectedByAppointingAuth:
  //     state.personnelSelectionBoard.loading.loadingSelectedByAppointingAuth,
  //   errorSelectedByAppointingAuth:
  //     state.personnelSelectionBoard.error.errorSelectedByAppointingAuth,
  // }))

  // Set data and columns to table
  // sorted by the Status Guide order (For CSC approval first ... Date of effectivity set last);
  // same status: latest application deadline first. Unknown statuses go last.
  const data = useMemo(() => {
    const order = status => {
      const i = publicationStatusGuide.findIndex(s => s.status === status)
      return i === -1 ? publicationStatusGuide.length : i
    }
    return (publicationPositions || [])
      .map(p => ({
        ...p,
        // RSP status: 'Set date of effectivity' when the GM picked applicant/s; old 'Date of effectivity set' = done
        postingStatus: displayPostingStatus(
          p.postingStatus,
          p.numberOfSelectedApplicants
        ),
      }))
      .sort(
        (a, b) =>
          order(a.postingStatus) - order(b.postingStatus) ||
          String(b.postingDeadline || '').localeCompare(
            String(a.postingDeadline || '')
          )
      )
  }, [publicationPositions])

  /**
   * Modal
   */
  const [modalData, setModalData] = useState({})

  // Deadline Modal
  const [showDeadline, setShowDeadline] = useState(false)

  const handleCloseDeadline = () => setShowDeadline(false)
  const handleShowDeadline = () => setShowDeadline(true)

  const deadline = rowData => {
    setModalData(rowData)
    handleShowDeadline()
  }

  // Exam Score Modal
  const [showExamScore, setShowExamScore] = useState(false)

  const handleCloseExamScore = () => setShowExamScore(false)
  const handleShowExamScore = () => setShowExamScore(true)

  const examScore = rowData => {
    setModalData(rowData)
    handleShowExamScore()
  }

  // Close Application and Assign PSB Members Modal
  const [showCloseApplication, setShowCloseApplication] = useState(false)

  const handleCloseCloseApplication = () => setShowCloseApplication(false)
  const handleShowCloseApplication = () => setShowCloseApplication(true)

  const closeApplication = rowData => {
    setModalData(rowData)
    handleShowCloseApplication()
  }

  // Send endorsement of qualified applicants to requesting entity
  const [showSendEndorsement, setShowSendEndorsement] = useState(false)

  const handleCloseSendEndorsement = () => setShowSendEndorsement(false)
  const handleShowSendEndorsement = () => setShowSendEndorsement(true)

  const sendEndorsement = rowData => {
    setModalData(rowData)
    handleShowSendEndorsement()
  }

  // View shortlisted applicants. The ones chosen by the requesting entity
  const [showViewShortlist, setShowViewShortlist] = useState(false)

  const handleCloseViewShortlist = () => setShowViewShortlist(false)
  const handleShowViewShortlist = () => setShowViewShortlist(true)

  const shortlist = rowData => {
    setModalData(rowData)
    handleShowViewShortlist()
  }

  // Schedule examination of shortlisted applicants
  const [showScheduleExam, setShowScheduleExam] = useState(false)

  const handleCloseScheduleExam = () => setShowScheduleExam(false)
  const handleShowScheduleExam = () => setShowScheduleExam(true)

  const scheduleExamination = rowData => {
    setModalData(rowData)
    handleShowScheduleExam()
  }

  // End the examination to proceed to scheduling of interview
  const [showExamDone, setShowExamDone] = useState(false)

  const handleCloseExamDone = () => setShowExamDone(false)
  const handleShowExamDone = () => setShowExamDone(true)

  const examDone = rowData => {
    setModalData(rowData)
    handleShowExamDone()
  }

  // Schedule interview of shortlisted applicants
  const [showScheduleInterview, setShowScheduleInterview] = useState(false)

  const handleCloseScheduleInterview = () => setShowScheduleInterview(false)
  const handleShowScheduleInterview = () => setShowScheduleInterview(true)

  const scheduleInterview = rowData => {
    setModalData(rowData)
    handleShowScheduleInterview()
  }

  // PSB result summary
  const [showPsbSummary, setShowPsbSummary] = useState(false)

  const handleClosePsbSummary = () => setShowPsbSummary(false)
  const handleShowPsbSummary = () => setShowPsbSummary(true)

  const psbSummary = rowData => {
    setModalData(rowData)
    handleShowPsbSummary()
  }

  // Send PSB summary to Appointing Authority
  const [showSendPsbSummary, setShowSendPsbSummary] = useState(false)

  const handleCloseSendPsbSummary = () => setShowSendPsbSummary(false)
  const handleShowSendPsbSummary = () => setShowSendPsbSummary(true)

  const sendPsbSummary = rowData => {
    setModalData(rowData)
    handleShowSendPsbSummary()
  }

  // View selected by Appointing Authority
  const [showViewSelectedByAppAuth, setShowViewSelectedByAppAuth] =
    useState(false)

  const handleCloseSelectedByAppAuth = () => setShowViewSelectedByAppAuth(false)
  const handleShowSelectedByAppAuth = () => setShowViewSelectedByAppAuth(true)

  const viewSelectedByAppAuth = rowData => {
    setModalData(rowData)
    handleShowSelectedByAppAuth()
  }

  // View all selection documents for download
  const [showSelectionDocuments, setShowSelectionDocuments] = useState(false)

  const handleCloseSelectionDocuments = () => setShowSelectionDocuments(false)
  const handleShowSelectionDocuments = () => setShowSelectionDocuments(true)

  const selectionDocuments = rowData => {
    setModalData(rowData)
    handleShowSelectionDocuments()
  }

  // Set effectivity date of appointment
  const [showSetAppointmentEffectivity, setShowSetAppointmentEffectivity] =
    useState(false)

  const handleCloseSetAppointmentEffectivity = () =>
    setShowSetAppointmentEffectivity(false)
  const handleShowSetAppointmentEffectivity = () =>
    setShowSetAppointmentEffectivity(true)

  const setAppointmentEffectivity = rowData => {
    setModalData(rowData)
    handleShowSetAppointmentEffectivity()
  }

  /* 
    Publication details (applied applicants, endorsed applicants, shortlisted applicants, psb scoring, 
      hired applicants )
    */
  const [showPublicationDetails, setShowPublicationDetails] = useState(false)

  const handleClosePublicationDetails = () => setShowPublicationDetails(false)
  const handleShowPublicationDetails = () => setShowPublicationDetails(true)

  const publicationDetails = rowData => {
    setModalData(rowData)
    handleShowPublicationDetails()
  }

  // ---------------- Overview (stages, waiting on, next action) ----------------
  const [stageFilter, setStageFilter] = useState(null)
  // finished publications are hidden unless asked for (they bury the active ones)
  const [showDone, setShowDone] = useState(false)

  const handlers = {
    deadline,
    closeApplication,
    sendEndorsement,
    scheduleExamination,
    scheduleInterview,
    examScore,
    sendPsbSummary,
    viewSelectedByAppAuth,
    setAppointmentEffectivity,
  }

  const pipelineRows = useMemo(
    () => data.map(row => ({ ...row, pipe: pipelineOf(row) })),
    [data]
  )
  const doneCount = pipelineRows.filter(r => r.pipe.owner === 'DONE').length
  const shownRows = pipelineRows.filter(
    r =>
      (showDone || r.pipe.owner !== 'DONE') &&
      (!stageFilter || r.pipe.stage === stageFilter)
  )
  const needHr = pipelineRows.filter(r => r.pipe.owner === 'HR').length

  /**
   * Everything HR can do with a publication at its current status (the old row menu),
   * shown in the Publication modal opened by View. The next action is the primary one.
   */
  const actionsFor = row => {
    const st = row.postingStatus
    const S = publicationStatus
    const list = []
    const add = (key, label, icon, fn) => list.push({ key, label, icon, fn })
    // always available: the applicants and their requirements (status changes are locked on the page once exams / interviews are scheduled)
    add(
      'applicants',
      `Applicants (${row.numberOfApplicants || 0})`,
      'bx-group',
      () =>
        navigate(
          `${location.pathname}/publications/${row.vppId}/applicants/${
            row.positionId
          }/${row.itemNumber}?status=${encodeURIComponent(st || '')}`
        )
      )
    if (st === S.FORCSCAPPROVAL)
      add('deadline', 'Set deadline', 'bx-calendar', deadline)
    if (st === S.OPENFORAPP)
      add(
        'closeApplication',
        'Close applications',
        'bx-lock-alt',
        closeApplication
      )
    if (st === S.CLOSEDFORAPP)
      add('sendEndorsement', 'Endorse to manager', 'bx-send', sendEndorsement)
    if (st === S.REQENTITYSELECTDONE) {
      add('shortlist', 'View shortlist', 'bx-list-check', shortlist)
      if (Number(row.withExam) === 1)
        add(
          'scheduleExamination',
          'Schedule exam',
          'bx-calendar-plus',
          scheduleExamination
        )
      else
        add(
          'scheduleInterview',
          'Schedule interview',
          'bx-calendar-plus',
          scheduleInterview
        )
    }
    if (st === S.SCHEDFOREXAM) {
      add('examScore', 'Enter exam scores', 'bx-edit', examScore)
      add('examDone', 'Close examination', 'bx-check-square', examDone)
    }
    if (st === S.EXAMDONE)
      add(
        'scheduleInterview',
        'Schedule interview',
        'bx-calendar-plus',
        scheduleInterview
      )
    if (st === S.SCHEDFORINTERVIEW && psbChairman)
      add('psbSummary', 'HRMPSB rating', 'bx-star', psbSummary)
    if (
      [
        S.INTERVIEWDONE,
        S.APPAUTHSELECTION,
        S.APPAUTHSELECTIONDONE,
        S.SETDOE,
        S.HIRINGDONE,
        S.DOESET,
      ].includes(st)
    )
      add(
        'selectionDocuments',
        'Selection documents',
        'bxs-file-pdf',
        selectionDocuments
      )
    if (st === S.INTERVIEWDONE && psbChairman)
      add('sendPsbSummary', 'Send summary to GM', 'bx-send', sendPsbSummary)
    if (st === S.APPAUTHSELECTIONDONE || st === S.SETDOE)
      add(
        'viewSelectedByAppAuth',
        st === S.APPAUTHSELECTIONDONE ? 'Close publication' : 'Selected by GM',
        'bx-user-check',
        viewSelectedByAppAuth
      )
    if (st === S.SETDOE)
      add(
        'setAppointmentEffectivity',
        'Set effectivity',
        'bx-calendar-check',
        setAppointmentEffectivity
      )
    return list.map(a => ({
      ...a,
      primary: a.key === row.pipe.action,
      // close the Publication modal, then open the step's own modal
      run: () => {
        handleClosePublicationDetails()
        a.fn(row)
      },
    }))
  }

  const tableRows = useMemo(
    () =>
      shownRows.map(r => ({
        ...r,
        stageName:
          r.pipe.stage > 5
            ? 'Completed'
            : `${r.pipe.stage} · ${PIPELINE_STAGES[r.pipe.stage - 1].name}`,
        currentStep: r.pipe.step,
        waitingOn: OWNERS[r.pipe.owner].label,
      })),
    [shownRows]
  )

  const pipelineColumns = useMemo(
    () => [
      { Header: 'ID', accessor: 'vppId', disableGlobalFilter: true },
      {
        Header: 'Position Title',
        accessor: 'positionTitle',
        Cell: cell => (
          <>
            <h5 className="font-size-14 mb-1">{cell.value}</h5>
            <p className="text-muted mb-0 font-size-12">
              {cell.row.original.assignment}
            </p>
          </>
        ),
      },
      { Header: 'Plantilla No.', accessor: 'itemNumber', disableFilters: true },
      {
        Header: 'Requested by',
        accessor: 'requestingEntity',
        Filter: SelectColumnFilter,
      },
      {
        Header: 'Stage',
        accessor: 'stageName',
        Filter: SelectColumnFilter,
        Cell: cell => {
          const stage = cell.row.original.pipe.stage
          return (
            <div style={{ minWidth: 150 }}>
              <Progress multi className="mb-1" style={{ height: 6 }}>
                {PIPELINE_STAGES.map(st => (
                  <Progress
                    bar
                    key={st.n}
                    value={20}
                    color={
                      st.n < stage || cell.row.original.pipe.owner === 'DONE'
                        ? 'success'
                        : st.n === stage
                        ? 'primary'
                        : 'light'
                    }
                    style={
                      st.n < PIPELINE_STAGES.length
                        ? { borderRight: '3px solid #fff' }
                        : undefined
                    }
                  />
                ))}
              </Progress>
              <span className="text-muted font-size-12">{cell.value}</span>
            </div>
          )
        },
      },
      {
        Header: 'Current Step',
        accessor: 'currentStep',
        Cell: cell => {
          const row = cell.row.original
          return (
            <>
              <div>{cell.value}</div>
              <span className="text-muted font-size-12">
                {row.postingStatus === publicationStatus.OPENFORAPP &&
                row.postingDeadline
                  ? `Deadline ${DateFormatter(
                      row.postingDeadline,
                      'MMMM DD, YYYY'
                    )}`
                  : row.schedule
                  ? `${
                      row.scheduleType === 'exam' ? 'Exam' : 'Interview'
                    } ${DateFormatter(row.schedule, 'MMMM DD, YYYY hh:mm A')}`
                  : `${row.numberOfApplicants || 0} applicant(s)`}
              </span>
            </>
          )
        },
      },
      {
        Header: 'Waiting On',
        accessor: 'waitingOn',
        Filter: SelectColumnFilter,
        Cell: cell => (
          <Badge
            color={OWNERS[cell.row.original.pipe.owner].color}
            className="me-2 font-size-12"
          >
            {cell.value}
          </Badge>
        ),
      },
      {
        Header: 'Actions',
        accessor: '',
        disableGlobalFilter: true,
        disableSortBy: true,
        Cell: cell => {
          const row = cell.row.original
          return (
            <div className="d-flex flex-wrap gap-2 align-items-center">
              <Button
                color="primary"
                outline
                size="sm"
                onClick={() => publicationDetails(row)}
              >
                <i className="bx bx-show me-1"></i>View
              </Button>
              {nextActionButton(row)}
            </div>
          )
        },
      },
    ],
    // handlers are recreated each render; the table only needs the rows
    []
  )

  const nextActionButton = row => {
    const { action, next, owner } = row.pipe
    if (!action || owner !== 'HR')
      return <span className="text-muted font-size-13">{next}</span>
    const button = (
      <Button color="primary" size="sm" onClick={() => handlers[action](row)}>
        {next}
      </Button>
    )
    // sending the PSB summary is for the PSB Chairman (as before)
    return action === 'sendPsbSummary' ? (
      <Can I="access" this="Psb_chairman" passThrough>
        {allowed =>
          allowed ? (
            button
          ) : (
            <span className="text-muted font-size-13">{next}</span>
          )
        }
      </Can>
    ) : (
      button
    )
  }

  // Debounce for year filter of publication
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedYearFilter(yearFilter)
    }, 1000)

    return () => clearTimeout(timeoutId)
  }, [yearFilter, 1000])

  // Fetch publicatons for the current year
  useEffect(() => {
    if (debouncedYearFilter !== 0) {
      dispatch(getApprovedPublicationPositions(debouncedYearFilter))
    }
  }, [debouncedYearFilter])

  return (
    <React.Fragment>
      {errorPubPos ? (
        <ToastrNotification toastType={'error'} notifMessage={errorPubPos} />
      ) : null}

      {errorPatchSwapPsbMember ? (
        <ToastrNotification
          toastType={'error'}
          notifMessage={errorPatchSwapPsbMember}
        />
      ) : null}

      {!isEmpty(patchSwapPsbMember) ? (
        <ToastrNotification
          toastType={'success'}
          notifMessage={'PSB member successfully assigned'}
        />
      ) : null}

      {loadingPubPos ? (
        <LoadingIndicator />
      ) : (
        <>
          <div className="top-right-filter-container">
            <Row className="justify-content-end">
              <Col md={3}>
                <Label for="year-filter">Year</Label>
                <Input
                  id="year-filter"
                  name="year-filter"
                  type="select"
                  onChange={e => {
                    setYearFilter(Number(e.target.value))
                  }}
                  value={yearFilter}
                >
                  {yearOptions.map(y => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </Input>
              </Col>
            </Row>
          </div>

          {/* 5 stages: same cards as the Dashboard; click to filter */}
          <Row className="row-cols-1 row-cols-md-3 row-cols-xl-5 g-3 mb-3">
            {PIPELINE_STAGES.map(st => {
              const inStage = pipelineRows.filter(r => r.pipe.stage === st.n)
              const hr = inStage.filter(r => r.pipe.owner === 'HR').length
              const on = stageFilter === st.n
              return (
                <Col key={st.n}>
                  <Card
                    tag="button"
                    type="button"
                    aria-pressed={on}
                    onClick={() => setStageFilter(on ? null : st.n)}
                    // outlined so the cards stand out from the white page; the selected stage in primary
                    className={classnames(
                      'mini-stats-wid w-100 h-100 mb-0 text-start border shadow-sm',
                      on ? 'border-primary' : 'border-light-subtle'
                    )}
                    style={{
                      borderWidth: on ? 2 : 1,
                      borderColor: on ? undefined : '#dfe3ea',
                      background: on ? 'rgba(85,110,230,0.06)' : '#fff',
                    }}
                  >
                    <CardBody>
                      <div className="d-flex">
                        <div className="flex-grow-1">
                          <p className="text-muted fw-medium mb-1">
                            {st.n}. {st.name}
                          </p>
                          <h4 className="mb-1">{inStage.length}</h4>
                          <p
                            className={classnames('mb-0 font-size-12', {
                              'text-danger': hr,
                              'text-muted': !hr,
                            })}
                          >
                            {hr ? `${hr} need HR` : 'Nothing for HR'}
                          </p>
                        </div>
                        <div className="mini-stat-icon avatar-sm rounded-circle bg-primary align-self-center">
                          <span className="avatar-title">
                            <i className={`bx ${st.icon} font-size-24`}></i>
                          </span>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </Col>
              )
            })}
          </Row>

          <div className="d-flex flex-wrap gap-3 align-items-center mb-2">
            <span className="text-muted">
              {pipelineRows.length} publications · {needHr} need HR
            </span>
            <div className="form-check mb-0">
              <Input
                type="checkbox"
                id="ps-show-done"
                className="form-check-input"
                checked={showDone}
                onChange={() => {}}
                onClick={() => setShowDone(!showDone)}
              />
              <Label className="form-check-label" for="ps-show-done">
                Show completed ({doneCount})
              </Label>
            </div>
            {stageFilter ? (
              <Button
                color="link"
                size="sm"
                className="p-0"
                onClick={() => setStageFilter(null)}
              >
                Show all stages
              </Button>
            ) : null}
          </div>

          <TablePublications
            columns={pipelineColumns}
            data={tableRows}
            collapsibleFilters
          />
        </>
      )}

      <Deadline
        showDeadline={showDeadline}
        modalData={modalData}
        handleCloseDeadline={handleCloseDeadline}
        yearFilter={debouncedYearFilter.toString()}
      />

      <ExamScore
        showExamScore={showExamScore}
        modalData={modalData}
        handleCloseExamScore={handleCloseExamScore}
      />

      <CloseApplicationPSBMemberAssignment
        showCloseApplication={showCloseApplication}
        modalData={modalData}
        handleCloseCloseApplication={handleCloseCloseApplication}
        yearFilter={debouncedYearFilter.toString()}
      />

      <SendEndorsementToRequestingEntity
        showSendEndorsement={showSendEndorsement}
        modalData={modalData}
        handleCloseSendEndorsement={handleCloseSendEndorsement}
        yearFilter={debouncedYearFilter.toString()}
      />

      <ViewShortlist
        showViewShortlist={showViewShortlist}
        modalData={modalData}
        handleCloseViewShortlist={handleCloseViewShortlist}
      />

      <ScheduleExam
        showScheduleExam={showScheduleExam}
        modalData={modalData}
        handleCloseScheduleExam={handleCloseScheduleExam}
        yearFilter={debouncedYearFilter.toString()}
      />

      <ExamDone
        showExamDone={showExamDone}
        modalData={modalData}
        handleCloseExamDone={handleCloseExamDone}
        yearFilter={debouncedYearFilter.toString()}
      />

      <ScheduleInterview
        showScheduleInterview={showScheduleInterview}
        modalData={modalData}
        handleCloseScheduleInterview={handleCloseScheduleInterview}
        yearFilter={debouncedYearFilter.toString()}
      />

      <PsbRating
        showPsbSummary={showPsbSummary}
        modalData={modalData}
        handleClosePsbSummary={handleClosePsbSummary}
        yearFilter={debouncedYearFilter.toString()}
      />

      <SendPsbSummaryToAppointingAuth
        showSendPsbSummary={showSendPsbSummary}
        modalData={modalData}
        handleCloseSendPsbSummary={handleCloseSendPsbSummary}
        yearFilter={debouncedYearFilter.toString()}
      />

      <ViewSelectedByAppointingAuth
        showViewSelectedByAppAuth={showViewSelectedByAppAuth}
        modalData={modalData}
        handleCloseSelectedByAppAuth={handleCloseSelectedByAppAuth}
        yearFilter={debouncedYearFilter.toString()}
      />

      <SelectionDocuments
        showSelectionDocuments={showSelectionDocuments}
        modalData={modalData}
        handleCloseSelectionDocuments={handleCloseSelectionDocuments}
      />

      <SetAppointmentEffectivity
        showSetAppointmentEffectivity={showSetAppointmentEffectivity}
        modalData={modalData}
        handleCloseSetAppointmentEffectivity={
          handleCloseSetAppointmentEffectivity
        }
        yearFilter={debouncedYearFilter.toString()}
      />

      <PublicationSummary
        showPublicationDetails={showPublicationDetails}
        modalData={modalData}
        handleClosePublicationDetails={handleClosePublicationDetails}
        actions={modalData && modalData.pipe ? actionsFor(modalData) : []}
      />
    </React.Fragment>
  )
}

PublicationPositions.propTypes = {
  cell: PropTypes.any,
}

export default PublicationPositions
