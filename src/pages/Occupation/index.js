import React, { useContext, useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchOccupations, resetOccupationResponses } from 'store/actions'
import { Can } from 'casl/Can'
import { Link, Navigate } from 'react-router-dom'
import { AbilityContext } from 'casl/Can'
import { getOccupationsSummary } from 'helpers/backend_helper'

import {
  Alert,
  Badge,
  Card,
  CardBody,
  Col,
  Modal,
  ModalBody,
  ModalHeader,
  Row,
  Table,
} from 'reactstrap'
import InRowAction from 'components/InRowAction/InRowAction'
import AddOccupationModal from 'components/Modal/Occupation/AddOccupationModal'
import EditOccupationModal from 'components/Modal/Occupation/EditOccupationModal'
import TableOccupations from 'components/Table/TableOccupations'
import Breadcrumbs from 'components/Common/Breadcrumb'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import ToastrNotification from 'components/Notifications/ToastrNotification'

// style
import 'styles/custom_gscwd/components/table.scss'

const Occupation = () => {
  const dispatch = useDispatch()

  const ability = useContext(AbilityContext)
  const canOccupations = ability.can('access', 'Occupations')
  const canAccess = canOccupations || ability.can('access', 'Competency')

  // positions / duties / competencies counts per occupation, positions in no occupation
  const [summary, setSummary] = useState({
    occupations: [],
    positionsWithoutOccupation: [],
  })
  const [showNoOccupation, setShowNoOccupation] = useState(false)
  const countsOf = id => summary.occupations.find(o => o._id === id) || {}

  const countCell = (key, warn) =>
    function CountCell(cell) {
      const value = countsOf(cell.row.values._id)[key]
      if (value === undefined) return '-'
      return warn && value > 0 ? (
        <Badge color="warning" className="text-dark">
          {value}
        </Badge>
      ) : (
        <span className={value === 0 ? 'text-danger' : ''}>{value}</span>
      )
    }

  const occupationColumns = [
    {
      Header: 'ID',
      accessor: '_id',
      disableGlobalFilter: true,
    },
    {
      Header: 'Occupation Name',
      accessor: 'occupationName',
      Cell: function NameCell(cell) {
        return (
          <Link to={`/occupations/${cell.row.values._id}`}>
            {cell.row.values.occupationName}
          </Link>
        )
      },
    },
    {
      Header: 'Positions',
      accessor: 'positionsCount',
      align: 'center',
      disableGlobalFilter: true,
      Cell: countCell('positions'),
    },
    {
      Header: 'Duties',
      accessor: 'dutiesCount',
      align: 'center',
      disableGlobalFilter: true,
      Cell: countCell('duties'),
    },
    {
      Header: 'Functional Competencies',
      accessor: 'competenciesCount',
      align: 'center',
      disableGlobalFilter: true,
      Cell: countCell('functionalCompetencies'),
    },
    {
      Header: 'Positions w/o Functional Competencies',
      accessor: 'missingCount',
      align: 'center',
      disableGlobalFilter: true,
      Cell: countCell('positionsWithoutFunctional', true),
    },
    {
      Header: 'Actions',
      align: 'center',
      accessor: '',
      disableGlobalFilter: true,
      Cell: function ActionDropdown(cell) {
        return (
          <div className="d-flex justify-content-center">
            <InRowAction
              buttonTitle={'Open'}
              viewRedirectUrl={'/occupations/' + cell.row.values._id}
            />
            {canOccupations ? (
              <InRowAction cell={cell} editModal={editModal} />
            ) : null}
          </div>
        )
      },
    },
  ]

  const { occupations, isLoading, error } = useSelector(state => ({
    occupations: state.Occupation.response.occupations,
    isLoading: state.Occupation.loading.occupationsLoading,
    error: state.Occupation.error.occupationsError,
  }))

  const columns = useMemo(() => occupationColumns, [summary, canOccupations])
  const data = useMemo(() => occupations, [occupations])

  useEffect(() => {
    dispatch(fetchOccupations())
    dispatch(resetOccupationResponses())
  }, [dispatch])

  // counts follow the list (also after adding / renaming an occupation)
  useEffect(() => {
    getOccupationsSummary()
      .then(res =>
        setSummary({
          occupations: res?.occupations || [],
          positionsWithoutOccupation: res?.positionsWithoutOccupation || [],
        })
      )
      .catch(() => null)
  }, [occupations])

  /**
   * Modal
   */
  const [modalData, setModalData] = useState({})

  // Add Occupation Modal
  const [showAdd, setShowAdd] = useState(false)
  const handleCloseAdd = () => setShowAdd(false)
  const handleShowAdd = () => setShowAdd(true)

  // Edit Modal
  const [showEdt, setShowEdt] = useState(false)

  const handleCloseEdt = () => setShowEdt(false)
  const handleShowEdt = () => setShowEdt(true)

  const editModal = rowData => {
    setModalData(rowData)
    handleShowEdt()
  }

  return (
    <>
      {canAccess ? (
        <div className="page-content">
          <div className="container-fluid">
            <Breadcrumbs breadcrumbItem="Occupations" />

            {error ? (
              <ToastrNotification toastType={'error'} notifMessage={error} />
            ) : null}

            {summary.positionsWithoutOccupation.length ? (
              <Alert color="warning" className="d-flex align-items-center">
                <i className="bx bx-error me-2 fs-4"></i>
                <span>
                  {summary.positionsWithoutOccupation.length} position/s are not
                  in an occupation, so they have no duties or competencies yet.
                </span>
                <button
                  className="btn btn-sm btn-warning ms-auto"
                  onClick={() => setShowNoOccupation(true)}
                >
                  View
                </button>
              </Alert>
            ) : null}

            <Modal
              isOpen={showNoOccupation}
              toggle={() => setShowNoOccupation(false)}
              size="lg"
              centered
            >
              <ModalHeader toggle={() => setShowNoOccupation(false)}>
                Positions not in an occupation
              </ModalHeader>
              <ModalBody>
                <p className="text-muted small">
                  Open an occupation and add them in its Positions tab.
                </p>
                <Table size="sm" responsive>
                  <thead className="table-light">
                    <tr>
                      <th>Item No.</th>
                      <th>Position Title</th>
                      <th>Assignment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.positionsWithoutOccupation.map(p => (
                      <tr key={p.positionId}>
                        <td>{p.itemNumber}</td>
                        <td>{p.positionTitle}</td>
                        <td>{p.assignment}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </ModalBody>
            </Modal>

            <Row>
              <Col>
                <Card>
                  <CardBody className="card-table">
                    {isLoading ? (
                      <LoadingIndicator />
                    ) : (
                      <>
                        {canOccupations ? (
                          <div className="top-right-actions">
                            <div className="form-group add-btn">
                              <button
                                onClick={handleShowAdd}
                                className="btn btn-info waves-effect waves-light"
                              >
                                <i className="fas fa-plus-square"></i> Add
                                Occupation
                              </button>
                            </div>
                          </div>
                        ) : null}
                        <TableOccupations columns={columns} data={data} />
                      </>
                    )}

                    <AddOccupationModal
                      showAdd={showAdd}
                      handleCloseAdd={handleCloseAdd}
                    />
                    <EditOccupationModal
                      showEdt={showEdt}
                      modalData={modalData}
                      handleCloseEdt={handleCloseEdt}
                    />
                    {/* <DeleteOccupationModal
                      showDel={showDel}
                      modalData={modalData}
                      handleCloseDel={handleCloseDel}
                    /> */}
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </div>
        </div>
      ) : (
        <Navigate to="/page-404" />
      )}
    </>
  )
}

export default Occupation
