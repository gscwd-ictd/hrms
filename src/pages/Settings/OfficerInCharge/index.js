import React, { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchOICList } from 'store/actions'
import { Row, Col, Card, CardBody, Container } from 'reactstrap'
import TableBase from 'components/Table/TableBase'
import Breadcrumbs from 'components/Common/Breadcrumb'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import InRowAction from 'components/InRowAction/InRowAction'
import AddOfficerInChargeModal from 'components/Modal/OfficerInCharge/AddOfficerInChargeModal'
import DeleteOfficerInChargeModal from 'components/Modal/OfficerInCharge/DeleteOfficerInChargeModal'
import { Can } from 'casl/Can'
import { Navigate } from 'react-router-dom'
import { patchOfficerInChargeWithRata } from 'helpers/backend_helper'

const OfficerInCharge = () => {
  const dispatch = useDispatch()

  const tableColumns = [
    {
      Header: 'ID',
      accessor: '_id',
      disableGlobalFilter: true,
    },
    {
      Header: 'Employee Name',
      accessor: 'employeeFullName',
    },
    {
      Header: 'Position',
      accessor: 'employeePosition',
    },
    {
      Header: 'OIC Position',
      accessor: 'oicPosition',
    },
    {
      Header: 'OIC Assignment',
      accessor: 'oicOrgName',
    },
    {
      Header: 'With RATA',
      accessor: 'withRata',
      align: 'center',
      disableGlobalFilter: true,
      Cell: function WithRataCell(cell) {
        const row = cell.row.original
        const withRata = Number(row.withRata) === 1
        return (
          <div className="form-check form-switch d-flex justify-content-center">
            <input
              type="checkbox"
              className="form-check-input"
              checked={withRata}
              title={
                withRata
                  ? 'With RATA: cannot be given overtime'
                  : 'No RATA: can be given overtime'
              }
              onChange={() => toggleWithRata(row, !withRata)}
            />
          </div>
        )
      },
    },
    {
      Header: 'Actions',
      accessor: '',
      align: 'center',
      disableGlobalFilter: true,
      Cell: function ActionDropdown(cell) {
        return <InRowAction cell={cell} deleteModal={deleteModal} />
      },
    },
  ]

  // redux state for Officer-In-Charge list
  const { oicList, loadingOicList, errorOicList } = useSelector(state => ({
    oicList: state.officerInCharge.oicList,
    loadingOicList: state.officerInCharge.loading.loadingOicList,
    errorOicList: state.officerInCharge.error.errorOicList,
  }))

  const columns = useMemo(() => tableColumns, [])
  const data = useMemo(() => oicList, [oicList])

  /**
   * Modal
   */
  const [modalData, setModalData] = useState({})

  // Assign OIC Modal
  const [showAdd, setShowAdd] = useState(false)
  const handleCloseAdd = () => setShowAdd(false)
  const handleShowAdd = () => setShowAdd(true)

  // Remove OIC Modal
  const [showDel, setShowDel] = useState(false)
  const handleCloseDel = () => setShowDel(false)
  const handleShowDel = () => setShowDel(true)

  // With RATA switch: an OIC without RATA can still be given overtime
  const [withRataError, setWithRataError] = useState(null)
  const toggleWithRata = async (row, withRata) => {
    const name = (row.employeeFullName || '').trim()
    const message = withRata
      ? `Set ${name} to WITH RATA? They can no longer be given overtime.`
      : `Set ${name} to NO RATA? They can be given overtime.`
    if (!window.confirm(message)) return
    try {
      setWithRataError(null)
      await patchOfficerInChargeWithRata(row._id, withRata)
      dispatch(fetchOICList())
    } catch (error) {
      setWithRataError(
        error?.response?.data?.message || 'Could not update RATA. Please try again.'
      )
    }
  }

  const deleteModal = rowData => {
    setModalData(rowData)
    handleShowDel()
  }

  // Initial request for Officer-In-Charge list
  useEffect(() => {
    dispatch(fetchOICList())
  }, [dispatch])

  return (
    <React.Fragment>
      <Can I="access" this="Officer_in_charge">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumbs
              title="Dashboard"
              titleUrl="/"
              breadcrumbItem="Officer-In-Charge"
            />

            {/* Notifications */}
            {withRataError ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={withRataError}
              />
            ) : null}
            {errorOicList ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorOicList}
              />
            ) : null}

            <Row>
              <Col className="col-12">
                <Card>
                  <CardBody className="card-table">
                    {loadingOicList ? (
                      <LoadingIndicator />
                    ) : (
                      <>
                        <div className="top-right-actions">
                          <div className="form-group add-btn">
                            <button
                              onClick={handleShowAdd}
                              className="btn btn-info waves-effect waves-light"
                            >
                              <i className="fas fa-plus-square"></i> Assign OIC
                            </button>
                          </div>
                        </div>
                        <TableBase columns={columns} data={data} />
                      </>
                    )}

                    {/* Modal */}
                    <AddOfficerInChargeModal
                      showAdd={showAdd}
                      handleCloseAdd={handleCloseAdd}
                    />
                    <DeleteOfficerInChargeModal
                      showDel={showDel}
                      handleCloseDel={handleCloseDel}
                      modalData={modalData}
                    />
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Officer_in_charge">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

export default OfficerInCharge
