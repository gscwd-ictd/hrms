import React, { useEffect, useState } from 'react'
import PropTypes from 'prop-types'
import classnames from 'classnames'
import { isEmpty } from 'lodash'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchSelectedByAppointingAuth,
  fetchApplicants,
  fetchEndorsedApplicants,
  fetchShortlistedApplicants,
  fetchPsbDetails,
  fetchPsbSummary,
} from 'store/actions'
import {
  Col,
  Row,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  Modal,
  ModalHeader,
  ModalBody,
  Button,
  Badge,
  Progress,
} from 'reactstrap'
import PublicationModalTitle from 'components/PersonnelSelection/PublicationModalTitle'
import { OWNERS, PIPELINE_STAGES } from 'constants/publicationPipeline'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import AppliedApplicants from './AppliedApplicants'
import EndorsedApplicants from './EndorsedApplicants'
import ShortlistedApplicants from './ShortlistedApplicants'
import HiredApplicants from './HiredApplicants'
import HrmpsbRating from './HrmpsbRating'
import HrmpsbDetails from './HrmpsbDetails'

const PublicationSummary = props => {
  const {
    showPublicationDetails,
    handleClosePublicationDetails,
    modalData,
    actions = [],
  } = props
  const pipe = modalData.pipe || null
  const dispatch = useDispatch()
  const [activeTab, setactiveTab] = useState('1')

  // redux state for all errors that each individual dispatch
  const {
    errorApplicants,
    errorSelectedByAppointingAuth,
    errorEndorsedApplicants,
    errorShortlistedApplicants,
    errorPsbDetails,
    errorPsbSummary,

    // Redux state for PSB remarks
    errorApplicantPsbRemarks,

    // Redux state for patch on swap of psb member
    patchSwapPsbMember,

    // tab counts
    applicantList,
    endorsedApplicantList,
    shortlistedApplicantList,
    selectedByAppointingAuth,
    psbDetails,
  } = useSelector(state => ({
    applicantList: state.applicants.applicantList,
    endorsedApplicantList: state.applicants.endorsedApplicantList,
    shortlistedApplicantList: state.applicants.shortlistedApplicantList,
    selectedByAppointingAuth:
      state.personnelSelectionBoard.response.selectedByAppointingAuth,
    psbDetails: state.personnelSelectionBoard.response.psbDetails,
    errorApplicants: state.applicants.error.errorApplicants,
    errorSelectedByAppointingAuth:
      state.personnelSelectionBoard.error.errorSelectedByAppointingAuth,
    errorEndorsedApplicants: state.applicants.error.errorEndorsedApplicants,
    errorShortlistedApplicants:
      state.applicants.error.errorShortlistedApplicants,
    errorPsbDetails: state.personnelSelectionBoard.error.errorPsbDetails,
    errorPsbSummary: state.personnelSelectionBoard.error.errorPsbSummary,

    errorApplicantPsbRemarks:
      state.personnelSelectionBoard.error.errorApplicantPsbRemarks,

    patchSwapPsbMember:
      state.personnelSelectionBoard.response.patchSwapPsbMember,
  }))

  const count = list => (Array.isArray(list) ? list.length : 0)
  const tabs = [
    { id: '1', label: 'Applied', n: count(applicantList) },
    {
      id: '2',
      label: 'Endorsed',
      n: count(
        endorsedApplicantList && endorsedApplicantList.postingApplicants
      ),
    },
    { id: '3', label: 'Shortlisted', n: count(shortlistedApplicantList) },
    {
      id: '4',
      label: 'HRMPSB Members',
      n: count(psbDetails && psbDetails.psbMembers),
    },
    { id: '6', label: 'HRMPSB Rating' },
    { id: '5', label: 'Selected by GM', n: count(selectedByAppointingAuth) },
  ]
  const primaryAction = actions.find(a => a.primary)
  const otherActions = actions.filter(a => !a.primary)

  // set active tab from toggling the navigation
  const toggle = tab => {
    if (activeTab !== tab) {
      setactiveTab(tab)
    }
  }

  // get psb summary
  const refetchPsbRating = () => {
    dispatch(fetchPsbSummary(modalData.vppId))
  }

  // get list of endorsed applicants
  useEffect(() => {
    if (showPublicationDetails) {
      dispatch(fetchApplicants(modalData.vppId))
      dispatch(fetchEndorsedApplicants(modalData.vppId))
      dispatch(fetchShortlistedApplicants(modalData.vppId))
      dispatch(fetchPsbDetails(modalData.vppId))
      dispatch(fetchPsbSummary(modalData.vppId))

      dispatch(fetchSelectedByAppointingAuth(modalData.vppId))
    }
  }, [showPublicationDetails])

  // reload table and reset form
  useEffect(() => {
    if (!isEmpty(patchSwapPsbMember)) {
      dispatch(fetchPsbDetails(modalData.vppId))
    }
  }, [patchSwapPsbMember])

  return (
    <>
      <Modal
        isOpen={showPublicationDetails}
        toggle={handleClosePublicationDetails}
        size="xl"
        centered
      >
        <ModalHeader toggle={handleClosePublicationDetails}>
          <PublicationModalTitle title="Publication" data={modalData} />
        </ModalHeader>

        {/* Error Notif */}
        {errorSelectedByAppointingAuth ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorSelectedByAppointingAuth}
          />
        ) : null}

        {errorApplicants ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorApplicants}
          />
        ) : null}

        {errorEndorsedApplicants ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorEndorsedApplicants}
          />
        ) : null}

        {errorShortlistedApplicants ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorShortlistedApplicants}
          />
        ) : null}

        {errorPsbDetails ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorPsbDetails}
          />
        ) : null}

        {errorPsbSummary ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorPsbSummary}
          />
        ) : null}

        {errorApplicantPsbRemarks ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorApplicantPsbRemarks}
          />
        ) : null}

        <ModalBody>
          {/* where the publication is */}
          <Row className="g-3">
            <Col md={3} sm={6}>
              <p className="text-muted mb-1 font-size-12">Status</p>
              <Badge color="primary" className="font-size-12">
                {modalData.postingStatus || '--'}
              </Badge>
            </Col>
            <Col md={3} sm={6}>
              <p className="text-muted mb-1 font-size-12">Stage</p>
              {pipe ? (
                <>
                  <Progress multi style={{ height: 6 }} className="mb-1">
                    {PIPELINE_STAGES.map(st => (
                      <Progress
                        bar
                        key={st.n}
                        value={20}
                        style={
                          st.n < PIPELINE_STAGES.length
                            ? { borderRight: '3px solid #fff' }
                            : undefined
                        }
                        color={
                          st.n < pipe.stage || pipe.owner === 'DONE'
                            ? 'success'
                            : st.n === pipe.stage
                            ? 'primary'
                            : 'light'
                        }
                      />
                    ))}
                  </Progress>
                  <span className="font-size-13">
                    {pipe.stage > 5
                      ? 'Completed'
                      : `${pipe.stage} of 5 · ${
                          PIPELINE_STAGES[pipe.stage - 1].name
                        }`}
                  </span>
                </>
              ) : (
                '--'
              )}
            </Col>
            <Col md={3} sm={6}>
              <p className="text-muted mb-1 font-size-12">Waiting on</p>
              {pipe ? (
                <Badge
                  color={OWNERS[pipe.owner].color}
                  className="font-size-12"
                >
                  {OWNERS[pipe.owner].label}
                </Badge>
              ) : (
                '--'
              )}
            </Col>
            <Col md={3} sm={6}>
              <p className="text-muted mb-1 font-size-12">
                Salary Grade · Requested by
              </p>
              <span className="font-size-13">
                SG {modalData.salaryGrade || '--'} ·{' '}
                {modalData.requestingEntity || '--'}
              </span>
            </Col>
          </Row>

          {/* next step and the actions available at this step */}
          {actions.length > 0 ? (
            <div className="border rounded p-3 mt-3 bg-light">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <div className="flex-grow-1">
                  <p className="text-muted mb-0 font-size-12 text-uppercase">
                    {pipe && pipe.owner === 'HR'
                      ? 'Your next step'
                      : 'Available actions'}
                  </p>
                  {pipe ? (
                    <h5 className="font-size-15 mb-0">{pipe.next}</h5>
                  ) : null}
                </div>
                {otherActions.map(a => (
                  <Button
                    key={a.key}
                    color="primary"
                    outline
                    size="sm"
                    onClick={a.run}
                  >
                    <i className={`bx ${a.icon} me-1`}></i>
                    {a.label}
                  </Button>
                ))}
                {primaryAction ? (
                  <Button color="primary" onClick={primaryAction.run}>
                    <i className={`bx ${primaryAction.icon} me-1`}></i>
                    {primaryAction.label}
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          <Row className="pt-3">
            <Col>
              {/* Tab Navigations */}
              <Nav tabs className="nav-tabs-custom nav-justified">
                {tabs.map(t => (
                  <NavItem key={t.id}>
                    <NavLink
                      style={{ cursor: 'pointer' }}
                      className={classnames({ active: activeTab === t.id })}
                      onClick={() => toggle(t.id)}
                    >
                      {t.label}
                      {t.n !== undefined ? (
                        <Badge
                          pill
                          color={activeTab === t.id ? 'primary' : 'light'}
                          className={classnames('ms-2', {
                            'text-dark': activeTab !== t.id,
                          })}
                        >
                          {t.n}
                        </Badge>
                      ) : null}
                    </NavLink>
                  </NavItem>
                ))}
              </Nav>

              {/* Tab Contents */}
              <TabContent activeTab={activeTab} className="p-3 text-muted">
                {/* Applied Applicants */}
                <TabPane tabId="1">
                  <Row>
                    <Col sm="12">
                      <AppliedApplicants modalData={modalData} />
                    </Col>
                  </Row>
                </TabPane>

                {/* Endorsed Applicants */}
                <TabPane tabId="2">
                  <Row>
                    <Col sm="12">
                      <EndorsedApplicants />
                    </Col>
                  </Row>
                </TabPane>

                {/* Shortlisted Applicants */}
                <TabPane tabId="3">
                  <Row>
                    <Col sm="12">
                      <ShortlistedApplicants />
                    </Col>
                  </Row>
                </TabPane>

                {/* PSB Details */}
                <TabPane tabId="4">
                  <Row>
                    <Col sm="12">
                      <HrmpsbDetails modalData={modalData} />
                    </Col>
                  </Row>
                </TabPane>

                {/* PSB Rating */}
                <TabPane tabId="6">
                  <Row>
                    <Col sm="12">
                      <>
                        <HrmpsbRating />

                        <div className="w-100 t-align-end">
                          <Button
                            onClick={() => refetchPsbRating()}
                            color="secondary"
                            outline
                            className="mt-2"
                          >
                            Reload <i className="fas fa-undo"></i>
                          </Button>
                        </div>
                      </>
                    </Col>
                  </Row>
                </TabPane>

                {/* Hired Applicants */}
                <TabPane tabId="5">
                  <Row>
                    <Col sm="12">
                      <HiredApplicants />
                    </Col>
                  </Row>
                </TabPane>
              </TabContent>
            </Col>
          </Row>
        </ModalBody>
      </Modal>
    </>
  )
}

PublicationSummary.propTypes = {
  showPublicationDetails: PropTypes.bool,
  handleClosePublicationDetails: PropTypes.func,
  modalData: PropTypes.object,
  actions: PropTypes.array,
}

export default PublicationSummary
