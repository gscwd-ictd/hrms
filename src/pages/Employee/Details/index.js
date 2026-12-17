import React, { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import {
  fetchEmployeePds,
  fetchEmpHeaderInfo,
  fetchEmpBasicInfo,
  fetchServiceRecords,
} from 'store/actions'
import { Can } from 'casl/Can'
import { Navigate, useParams } from 'react-router-dom'
import {
  Row,
  Col,
  Card,
  CardBody,
  Container,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  Button,
} from 'reactstrap'
import Breadcrumb from 'components/Common/Breadcrumb'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import {
  getEmployeePhotoAndSignature,
  putEmployeePhoto,
  putEmployeeSignature,
} from 'helpers/backend_helper'
import PersonalDataSheet from 'components/PersonalDataSheet/Employee'
import BasicInformationView from 'components/PersonalDataSheet/Basic'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import EmployeeCard from 'components/Common/EmployeeCard'
import ComingSoon from 'components/Utility/ComingSoon'
import classnames from 'classnames'
import { natureOfAppointments } from 'constants/natureOfAppointments'
import EditEmployeeInformationModal from 'components/Modal/Employee/EditEmployeeInformationModal'
import ServiceRecord from 'components/ServiceRecord'
import LearningAndDevelopment from 'components/LearningAndDevelopment'

const EmployeePds = () => {
  const [activeTab, setactiveTab] = useState('1')

  const dispatch = useDispatch()
  const { employeeId, natureOfAppointment } = useParams()

  const {
    employeeHeaderInformation,
    loadingEmpHeaderInfo,
    errorEmpHeaderInfo,

    loadingEmpBasicInfo,
    errorEmpBasicInfo,

    loadingServiceRecords,
    errorServiceRecords,

    // loadingEmpTrainings,
    // errorEmpTrainings,
  } = useSelector(state => ({
    employeeHeaderInformation: state.employee.employeeHeaderInformation.data,
    loadingEmpHeaderInfo: state.employee.employeeHeaderInformation.isLoading,
    errorEmpHeaderInfo: state.employee.employeeHeaderInformation.error,

    loadingEmpBasicInfo: state.employee.isLoading,
    errorEmpBasicInfo: state.employee.error,

    loadingServiceRecords: state.serviceRecord.isLoading,
    errorServiceRecords: state.serviceRecord.error,

    // loadingEmpTrainings: state.learningDevelopment.isLoading,
    // errorEmpTrainings: state.learningDevelopment.error,
  }))

  /**
   * Photo (Employee Portal profile) and signature upload
   */
  const [images, setImages] = useState({ photoUrl: null, signatureUrl: null })
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [uploadingSignature, setUploadingSignature] = useState(false)
  const [imageMessage, setImageMessage] = useState(null) // { type, text }

  const loadImages = () =>
    getEmployeePhotoAndSignature(employeeId)
      .then(res =>
        setImages({
          photoUrl: res?.photoUrl || null,
          signatureUrl: res?.signatureUrl || null,
        })
      )
      .catch(() => null)

  const uploadImage = (kind, file) => {
    if (file.size > 5 * 1024 * 1024) {
      setImageMessage({
        type: 'error',
        text: 'The image must be 5 MB or smaller.',
      })
      return
    }
    const isPhoto = kind === 'photo'
    const setUploading = isPhoto ? setUploadingPhoto : setUploadingSignature
    setUploading(true)
    setImageMessage(null)
    ;(isPhoto ? putEmployeePhoto : putEmployeeSignature)(employeeId, file)
      .then(res => {
        setImages(current => ({
          ...current,
          ...(isPhoto
            ? {
                photoUrl: res?.photoUrl
                  ? `${res.photoUrl}?v=${Date.now()}`
                  : current.photoUrl,
              }
            : {
                signatureUrl: res?.signatureUrl
                  ? `${res.signatureUrl}?v=${Date.now()}`
                  : current.signatureUrl,
              }),
        }))
        setImageMessage({
          type: 'success',
          text: isPhoto
            ? 'Photo uploaded (saved as 600 x 600 JPG).'
            : 'Signature uploaded (saved as 600 x 600 PNG).',
        })
      })
      .catch(error =>
        setImageMessage({
          type: 'error',
          text:
            error?.response?.data?.message ||
            `The ${isPhoto ? 'photo' : 'signature'} could not be uploaded.`,
        })
      )
      .finally(() => setUploading(false))
  }

  /**
   * Modal
   */
  // Edit Modal
  const [showEdt, setShowEdt] = useState(false)
  const toggleEdit = () => setShowEdt(!showEdt)

  const toggleTab = tab => {
    if (activeTab !== tab) {
      setactiveTab(tab)
    }
  }

  useEffect(() => {
    dispatch(fetchEmpHeaderInfo(employeeId))
    dispatch(fetchServiceRecords(employeeId))
    loadImages()

    // COMMENT OUT WHEN ROUTE IS AVAILABLE
    // dispatch(fetchEmployeeTrainings(employeeId))

    if (
      natureOfAppointment === natureOfAppointments.PERMANENT ||
      natureOfAppointment === natureOfAppointments.CASUAL
    ) {
      dispatch(fetchEmployeePds(employeeId))
      // PWD / Solo Parent dates for the edit form
      dispatch(fetchEmpBasicInfo(employeeId))
    } else {
      setactiveTab('2')
      dispatch(fetchEmpBasicInfo(employeeId))
    }
  }, [dispatch])

  return (
    <React.Fragment>
      <Can I="access" this="Employees">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumb
              title="Employee"
              titleUrl="/employees"
              breadcrumbItem="Personal Data Sheet"
            />

            {imageMessage ? (
              <ToastrNotification
                toastType={imageMessage.type}
                notifMessage={imageMessage.text}
              />
            ) : null}

            {errorEmpHeaderInfo ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorEmpHeaderInfo}
              />
            ) : null}

            {errorEmpBasicInfo ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorEmpBasicInfo}
              />
            ) : null}

            {errorServiceRecords ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorServiceRecords}
              />
            ) : null}

            <Row>
              <Col lg={12}>
                <Card>
                  <CardBody className="card-table">
                    {loadingEmpHeaderInfo ? (
                      <LoadingIndicator />
                    ) : (
                      <EmployeeCard
                        name={employeeHeaderInformation?.fullName}
                        companyId={employeeHeaderInformation?.companyId}
                        photoUrl={
                          images.photoUrl || employeeHeaderInformation?.photoUrl
                        }
                        positionTitle={
                          employeeHeaderInformation?.assignment?.positionTitle
                        }
                        natureOfAppointment={natureOfAppointment}
                        width={100}
                        height={100}
                        onUploadPhoto={file => uploadImage('photo', file)}
                        uploadingPhoto={uploadingPhoto}
                        showSignature={true}
                        signatureUrl={images.signatureUrl}
                        onUploadSignature={file =>
                          uploadImage('signature', file)
                        }
                        uploadingSignature={uploadingSignature}
                      />
                    )}
                  </CardBody>
                </Card>
              </Col>

              <Col lg={12}>
                <Card>
                  <CardBody>
                    {/* Navigation tabs */}
                    <Nav pills className=" nav-justified">
                      {natureOfAppointment === natureOfAppointments.PERMANENT ||
                      natureOfAppointment === natureOfAppointments.CASUAL ? (
                        <NavItem>
                          <NavLink
                            style={{ cursor: 'pointer' }}
                            className={classnames({
                              active: activeTab === '1',
                            })}
                            onClick={() => {
                              toggleTab('1')
                            }}
                          >
                            <span className="d-none d-sm-block">
                              <i className="fas fa-address-card fs-5 me-1"></i>{' '}
                              Personal Data Sheet
                            </span>
                          </NavLink>
                        </NavItem>
                      ) : (
                        <NavItem>
                          <NavLink
                            style={{ cursor: 'pointer' }}
                            className={classnames({
                              active: activeTab === '2',
                            })}
                            onClick={() => {
                              toggleTab('2')
                            }}
                          >
                            <span className="d-none d-sm-block">
                              <i className="fas fa-address-card fs-5 me-1"></i>{' '}
                              Basic Information
                            </span>
                          </NavLink>
                        </NavItem>
                      )}
                      {/* Service Record tab: module Employee Service Record */}
                      <Can I="access" this="Employee_service_record">
                        <NavItem>
                          <NavLink
                            style={{ cursor: 'pointer' }}
                            className={classnames({
                              active: activeTab === '3',
                            })}
                            onClick={() => {
                              toggleTab('3')
                            }}
                          >
                            <span className="d-none d-sm-block">
                              <i className="fas fa-folder-open fs-5 me-1"></i>{' '}
                              Service Record
                            </span>
                          </NavLink>
                        </NavItem>
                      </Can>

                      <NavItem>
                        <NavLink
                          style={{ cursor: 'pointer' }}
                          className={classnames({
                            active: activeTab === '4',
                          })}
                          onClick={() => {
                            toggleTab('4')
                          }}
                        >
                          <span className="d-none d-sm-block">
                            <i className="far fa-lightbulb fs-5 me-1"></i>{' '}
                            Learning & Development
                          </span>
                        </NavLink>
                      </NavItem>

                      <NavItem>
                        <NavLink
                          style={{ cursor: 'pointer' }}
                          className={classnames({
                            active: activeTab === '5',
                          })}
                          onClick={() => {
                            toggleTab('5')
                          }}
                        >
                          <span className="d-none d-sm-block">
                            <i className="fas fa-tasks fs-5 me-1"></i>{' '}
                            Performance Rating
                          </span>
                        </NavLink>
                      </NavItem>
                      <NavItem>
                        <NavLink
                          style={{ cursor: 'pointer' }}
                          className={classnames({
                            active: activeTab === '6',
                          })}
                          onClick={() => {
                            toggleTab('6')
                          }}
                        >
                          <span className="d-none d-sm-block">
                            <i className="fas fa-trophy fs-5 me-1"></i> Rewards
                            and Recognition
                          </span>
                        </NavLink>
                      </NavItem>
                    </Nav>

                    {/* Tab containers */}
                    <TabContent
                      activeTab={activeTab}
                      className="p-3 text-muted"
                    >
                      {natureOfAppointment === natureOfAppointments.PERMANENT ||
                      natureOfAppointment === natureOfAppointments.CASUAL ? (
                        <TabPane tabId="1">
                          <Row>
                            <Col sm="12">
                              {loadingEmpBasicInfo ? (
                                <LoadingIndicator />
                              ) : (
                                <>
                                  <div className="form-group d-flex justify-content-end mb-4">
                                    <Can I="access" this="Employees_basic_info">
                                      <Button
                                        onClick={toggleEdit}
                                        className="btn btn-info waves-effect waves-light"
                                      >
                                        <i className="fas fa-edit"></i>&nbsp;
                                        Update Basic Details
                                      </Button>
                                    </Can>
                                  </div>

                                  <PersonalDataSheet employeeId={employeeId} />
                                </>
                              )}
                            </Col>
                          </Row>
                        </TabPane>
                      ) : (
                        <TabPane tabId="2">
                          <Row>
                            <Col sm="12">
                              {loadingEmpBasicInfo ? (
                                <LoadingIndicator />
                              ) : (
                                <>
                                  <div className="form-group d-flex justify-content-end mb-4">
                                    <Can I="access" this="Employees_basic_info">
                                      <Button
                                        onClick={toggleEdit}
                                        className="btn btn-info waves-effect waves-light"
                                      >
                                        <i className="fas fa-edit"></i>&nbsp;
                                        Update Basic Details
                                      </Button>
                                    </Can>
                                  </div>

                                  <BasicInformationView />
                                </>
                              )}
                            </Col>
                          </Row>
                        </TabPane>
                      )}

                      {/* SERVICE RECORD */}
                      <TabPane tabId="3">
                        <Row>
                          <Col sm="12">
                            {loadingServiceRecords ? (
                              <LoadingIndicator />
                            ) : (
                              <Can I="access" this="Employee_service_record">
                                <ServiceRecord />
                              </Can>
                            )}
                          </Col>
                        </Row>
                      </TabPane>

                      {/* TRAININGS: PDS (permanent/casual) and LND (LMS, all appointments) */}
                      <TabPane tabId="4">
                        {loadingEmpBasicInfo ? (
                          <LoadingIndicator />
                        ) : (
                          <LearningAndDevelopment
                            employeeId={employeeId}
                            employeeName={employeeHeaderInformation?.fullName}
                            showPds={
                              natureOfAppointment ===
                                natureOfAppointments.PERMANENT ||
                              natureOfAppointment ===
                                natureOfAppointments.CASUAL
                            }
                          />
                        )}
                      </TabPane>

                      {/* PERFORMANCE RECORD */}
                      <TabPane tabId="5">
                        <ComingSoon />
                      </TabPane>

                      {/* REWARDS AND RECOGNITION */}
                      <TabPane tabId="6">
                        <ComingSoon />
                      </TabPane>
                    </TabContent>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </Container>

          <EditEmployeeInformationModal isOpen={showEdt} toggle={toggleEdit} />
        </div>
      </Can>

      <Can not I="access" this="Employees">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

export default EmployeePds
