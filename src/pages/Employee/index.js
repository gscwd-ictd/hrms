import React, { useMemo, useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchEmployeeList } from 'store/actions'
import { getInactiveEmployeeList } from 'helpers/backend_helper'
import PropTypes from 'prop-types'
import { Can } from 'casl/Can'
import { Navigate } from 'react-router-dom'
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  Dropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
} from 'reactstrap'
import PermanentPortalRegistrationModal from 'components/Modal/Employee/PermanentPortalRegistrationModal'
import CasJoCosPortalRegistrationModal from 'components/Modal/Employee/CasJoCosPortalRegistrationModal'
import TableEmployeeList from 'components/Table/TableEmployeeList'
import { SelectColumnFilter } from 'components/Filters/SelectColumnFilter'
import Breadcrumb from 'components/Common/Breadcrumb'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import EmployeeIcon from 'components/Common/EmployeeIcon'
import { natureOfAppointments } from 'constants/natureOfAppointments'
import InRowAction from 'components/InRowAction/InRowAction'
import { usePendingCounts, countBadgeText } from 'functions/PendingCounts'

const SEPARATION_REASONS = {
  optional_retirement: 'Optional Retirement',
  mandatory_retirement: 'Mandatory Retirement',
  end_of_contract: 'End of Contract',
  resignation: 'Resignation',
  death: 'Death',
}

/** Employees: Active Roll (roll="active") or Inactive Roll (roll="inactive": latest NOSI/NOSA status 'inactive') */
const EmployeeList = ({ roll = 'active' }) => {
  // accepted applicants waiting for Register Permanent Employee
  const pendingCounts = usePendingCounts()
  const dispatch = useDispatch()
  const isInactiveRoll = roll === 'inactive'

  const tableColumns = [
    {
      Header: '',
      accessor: 'employmentDetails.employeeId',
      disableGlobalFilter: true,
    },
    {
      Header: '',
      accessor: 'employmentDetails',
      align: 'center',
      disableGlobalFilter: true,
      Cell: cell => {
        const { employmentDetails, personalDetails } = cell.row.original
        return (
          <EmployeeIcon
            avatarUrl={employmentDetails.avatarUrl}
            name={personalDetails.fullName}
            width={60}
            height={60}
          />
        )
      },
    },
    {
      Header: 'Company ID No.',
      accessor: 'employmentDetails.companyId',
      align: 'center',
    },
    {
      Header: 'Name',
      accessor: 'personalDetails.fullName',
    },
    {
      Header: '',
      accessor: 'employmentDetails.positionId',
      disableGlobalFilter: true,
    },
    {
      Header: 'Position Title',
      accessor: 'employmentDetails.positionTitle',
    },
    {
      Header: 'Assignment',
      accessor: 'employmentDetails.assignment.name',
      disableGlobalFilter: true,
      Filter: SelectColumnFilter,
    },
    {
      Header: 'Appointment',
      accessor: 'employmentDetails.natureOfAppointment',
      disableGlobalFilter: true,
      Cell: cell => {
        return (
          <p className=" text-capitalize">
            {cell.row.values[`employmentDetails.natureOfAppointment`]}
          </p>
        )
      },
      Filter: SelectColumnFilter,
    },
    ...(isInactiveRoll
      ? [
          {
            Header: 'Separation',
            accessor: 'employmentDetails.separationReason',
            disableGlobalFilter: true,
            Cell: cell =>
              SEPARATION_REASONS[
                cell.row.original.employmentDetails.separationReason
              ] ||
              cell.row.original.employmentDetails.separationReason ||
              '-',
            Filter: SelectColumnFilter,
          },
          {
            Header: 'Effectivity',
            accessor: 'employmentDetails.separationDate',
            align: 'center',
            disableGlobalFilter: true,
          },
        ]
      : []),
    {
      Header: 'Actions',
      accessor: '',
      align: 'center',
      disableGlobalFilter: true,
      disableSortBy: true,
      Cell: cell => {
        return (
          <div className="d-flex">
            <InRowAction
              viewRedirectUrl={
                '/employees/details/' +
                `${convertToUrlString(
                  cell.row.values['employmentDetails.natureOfAppointment']
                )}` +
                cell.row.values['employmentDetails.employeeId']
              }
            />

            {cell.row.values[`employmentDetails.natureOfAppointment`] ===
            'permanent' ? (
              <InRowAction
                viewRedirectUrl2={
                  '/plantilla/' +
                  `${convertToUrlString(
                    cell.row.values['employmentDetails.natureOfAppointment']
                  )}` +
                  `${cell.row.values['employmentDetails.positionId']}`
                }
                icon={'fas fa-briefcase'}
              />
            ) : null}
          </div>
        )
      },
    },
  ]

  /**
   * Modal
   */
  const [modalData, setModalData] = useState({})

  // Register Employee to Portal
  const [registerDropdown, setRegisterDropdown] = useState(false)
  const [modalNatureOfAppointment, setModalNatureOfAppointment] = useState('')

  const [showAddPerm, setShowAddPerm] = useState(false)
  const handleCloseAddPerm = () => setShowAddPerm(false)
  const handleShowAddPerm = () => setShowAddPerm(true)

  const [showAddCasJoCos, setShowAddCasJoCos] = useState(false)
  const handleCloseAddCasJoCos = () => setShowAddCasJoCos(false)
  const handleShowAddCasJoCos = () => setShowAddCasJoCos(true)

  //  function to convert string
  const convertToUrlString = str => {
    if (typeof str === 'string') {
      return str.replace(/\s+/g, '-') + '/'
    }
  }

  const {
    employeeListRes,
    isLoading: isLoadingActive,
    error: errorActive,
  } = useSelector(state => ({
    employeeListRes: state.employee.employeeListRes,
    isLoading: state.employee.isLoading,
    error: state.employee.error,
  }))

  // Inactive Roll
  const [inactiveList, setInactiveList] = useState([])
  const [isLoadingInactive, setIsLoadingInactive] = useState(false)
  const [errorInactive, setErrorInactive] = useState(null)

  const isLoading = isInactiveRoll ? isLoadingInactive : isLoadingActive
  const error = isInactiveRoll ? errorInactive : errorActive

  const columns = useMemo(() => tableColumns, [roll])
  const data = useMemo(
    () => (isInactiveRoll ? inactiveList : employeeListRes),
    [isInactiveRoll, inactiveList, employeeListRes]
  )

  useEffect(() => {
    if (!isInactiveRoll) {
      dispatch(fetchEmployeeList())
      return
    }
    setIsLoadingInactive(true)
    setErrorInactive(null)
    getInactiveEmployeeList()
      .then(res => setInactiveList(Array.isArray(res) ? res : []))
      .catch(err =>
        setErrorInactive(
          err?.response?.data?.message ||
            'Error: Failed to retrieve the Inactive Roll'
        )
      )
      .finally(() => setIsLoadingInactive(false))
  }, [dispatch, isInactiveRoll])

  return (
    <React.Fragment>
      <Can I="access" this="Employees">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumb
              title="Dashboard"
              titleUrl="/"
              breadcrumbItem={isInactiveRoll ? 'Inactive Roll' : 'Active Roll'}
            />

            {error ? (
              <ToastrNotification toastType={'error'} notifMessage={error} />
            ) : null}

            <Row>
              <Col lg={12}>
                <Card>
                  <CardBody className="card-table">
                    {isLoading ? (
                      <LoadingIndicator />
                    ) : (
                      <>
                        {!isInactiveRoll ? (
                          <div className="top-right-actions">
                            <div className="form-group add-btn">
                              <div className="btn-group">
                                <Dropdown
                                  isOpen={registerDropdown}
                                  toggle={() => {
                                    setRegisterDropdown(!registerDropdown)
                                  }}
                                >
                                  <DropdownToggle
                                    tag="button"
                                    className="btn btn-info"
                                  >
                                    <i className="fas fa-plus-square"></i>&nbsp;
                                    Employee Registration
                                    {pendingCounts.permanentOnboarding > 0 ? (
                                      <span
                                        className="badge rounded-pill bg-danger ms-2"
                                        title="Accepted applicants to register as Permanent"
                                      >
                                        {countBadgeText(
                                          pendingCounts.permanentOnboarding
                                        )}
                                      </span>
                                    ) : null}
                                  </DropdownToggle>

                                  <DropdownMenu className="dropdown-menu-end">
                                    <DropdownItem
                                      onClick={() => handleShowAddPerm()}
                                    >
                                      Permanent
                                      {pendingCounts.permanentOnboarding > 0 ? (
                                        <span className="badge rounded-pill bg-danger ms-2">
                                          {countBadgeText(
                                            pendingCounts.permanentOnboarding
                                          )}
                                        </span>
                                      ) : null}
                                    </DropdownItem>
                                    <DropdownItem
                                      onClick={() => {
                                        handleShowAddCasJoCos()
                                        setModalNatureOfAppointment(
                                          natureOfAppointments.CASUAL
                                        )
                                      }}
                                    >
                                      Casual
                                    </DropdownItem>
                                    <DropdownItem
                                      onClick={() => {
                                        handleShowAddCasJoCos()
                                        setModalNatureOfAppointment(
                                          natureOfAppointments.JOB_ORDER
                                        )
                                      }}
                                    >
                                      Job Order
                                    </DropdownItem>
                                  </DropdownMenu>
                                </Dropdown>
                              </div>
                            </div>
                          </div>
                        ) : null}
                        <TableEmployeeList columns={columns} data={data} />
                      </>
                    )}

                    {/* Modals for Actions */}
                    <PermanentPortalRegistrationModal
                      showAddPerm={showAddPerm}
                      handleCloseAddPerm={handleCloseAddPerm}
                    />

                    <CasJoCosPortalRegistrationModal
                      showAddCasJoCos={showAddCasJoCos}
                      modalNatureOfAppointment={modalNatureOfAppointment}
                      handleCloseAddCasJoCos={handleCloseAddCasJoCos}
                    />
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Employees">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

EmployeeList.propTypes = {
  cell: PropTypes.any,
  roll: PropTypes.oneOf(['active', 'inactive']),
}

export default EmployeeList
