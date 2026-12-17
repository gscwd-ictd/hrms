import React, { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { Can } from 'casl/Can'
import { Navigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchPublicationsWithHiredApplicants } from 'store/actions'
import TableHiringResults from 'components/Table/TableHiringResults'
import {
  Container,
  Card,
  CardBody,
  Button,
  Row,
  Col,
  Label,
  Input,
} from 'reactstrap'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import Breadcrumb from 'components/Common/Breadcrumb'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import HiredApplicants from 'components/Modal/HiringResults/HiredApplicants'
import dayjs from 'dayjs'

// style
import 'styles/custom_gscwd/components/table.scss'

const HiringResults = () => {
  const dispatch = useDispatch()

  const [yearFilter, setYearFilter] = useState(dayjs().year())
  const [debouncedYearFilter, setDebouncedYearFilter] = useState(dayjs().year())

  const tableColumns = [
    {
      Header: 'ID',
      accessor: 'vppId',
      disableGlobalFilter: true,
      vertical: 'middle',
    },
    {
      Header: 'Effectivity Date',
      accessor: 'effectivityDate',
      vertical: 'middle',
    },
    {
      Header: 'Position Title',
      accessor: 'positionTitle',
      vertical: 'middle',
      // hired applicant/s without DBM-CSC details: flagged (same rule as the sidebar badge)
      Cell: cell => (
        <>
          <div>{cell.value}</div>
          {Number(cell.row.original.withoutDbmCsc) > 0 ? (
            <span className="badge bg-warning text-dark mt-1">
              <i className="fas fa-exclamation-triangle me-1"></i>
              Needs DBM-CSC details ({cell.row.original.withoutDbmCsc})
            </span>
          ) : null}
        </>
      ),
    },
    {
      Header: 'Assigned To',
      accessor: 'assignedTo',
      vertical: 'middle',
    },
    {
      Header: 'Plantilla No/s.',
      accessor: 'plantillaNumber',
      vertical: 'middle',
    },
    {
      Header: 'Selected Applicant/s',
      accessor: 'selected',
      vertical: 'middle',
    },
    {
      Header: 'Actions',
      accessor: '',
      align: 'center',
      disableGlobalFilter: true,
      Cell: function ActionDropdown(cell) {
        return (
          <Button
            onClick={() => openHiredApplicantsModal(cell.row.values)}
            className="btn btn-info waves-effect waves-light"
          >
            <i className="fas fa-user-check"></i> Applicants
          </Button>
        )
      },
    },
  ]

  // redux state for publications with hired applicants
  const {
    publicationsWithHiredApplicants,
    loadingPublicationsWithHiredApplicants,
    errorPublicationsWithHiredApplicants,
  } = useSelector(state => ({
    publicationsWithHiredApplicants:
      state.publications.publicationsWithHiredApplicants,
    loadingPublicationsWithHiredApplicants:
      state.publications.loading.loadingPublicationsWithHiredApplicants,
    errorPublicationsWithHiredApplicants:
      state.publications.error.errorPublicationsWithHiredApplicants,
  }))

  const columns = useMemo(() => tableColumns, [])
  // most recent effectivity date first, then position title A-Z (no effectivity date: last)
  const data = useMemo(
    () =>
      [...(publicationsWithHiredApplicants || [])].sort((a, b) => {
        // the ones needing DBM-CSC details first
        const needA = Number(a.withoutDbmCsc) > 0 ? 1 : 0
        const needB = Number(b.withoutDbmCsc) > 0 ? 1 : 0
        if (needA !== needB) return needB - needA
        const dateA = a.effectivityDate || ''
        const dateB = b.effectivityDate || ''
        if (dateA !== dateB) return dateA < dateB ? 1 : -1
        return (a.positionTitle || '').localeCompare(b.positionTitle || '')
      }),
    [publicationsWithHiredApplicants]
  )

  /**
   * Modal
   */
  const [modalData, setModalData] = useState({})

  // Open modal for hired applicants
  const [showHiredApplicants, setShowHiredApplicants] = useState(false)
  const handleCloseHiredApplicantsModal = () => setShowHiredApplicants(false)
  const handleShowHiredApplicantsModal = () => setShowHiredApplicants(true)

  const openHiredApplicantsModal = rowData => {
    setModalData(rowData)
    handleShowHiredApplicantsModal()
  }

  // Debounce for year filter of publication
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setDebouncedYearFilter(yearFilter)
    }, 1000)

    return () => clearTimeout(timeoutId)
  }, [yearFilter, 1000])

  useEffect(() => {
    dispatch(fetchPublicationsWithHiredApplicants(debouncedYearFilter))
  }, [debouncedYearFilter])

  return (
    <React.Fragment>
      <Can I="access" this="Results_of_hiring">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumb
              title="Dashboard"
              titleUrl="/"
              breadcrumbItem="Hiring Results"
            />

            {errorPublicationsWithHiredApplicants ? (
              <ToastrNotification
                toastType={'error'}
                notifMessage={errorPublicationsWithHiredApplicants}
              />
            ) : null}

            <Card>
              <CardBody className="card-table">
                {loadingPublicationsWithHiredApplicants ? (
                  <LoadingIndicator />
                ) : (
                  <>
                    <div className="top-right-filter-container">
                      <Row className="justify-content-end">
                        <Col md={3}>
                          <Label for="year-filter">Year</Label>
                          <Input
                            name="year-filter"
                            type="number"
                            min="2000"
                            max="2099"
                            step="1"
                            onChange={e => {
                              setYearFilter(e.target.value)
                            }}
                            value={yearFilter}
                          />
                        </Col>
                      </Row>
                    </div>

                    <TableHiringResults columns={columns} data={data} />
                  </>
                )}

                <HiredApplicants
                  modalData={modalData}
                  showHiredApplicants={showHiredApplicants}
                  handleCloseHiredApplicantsModal={
                    handleCloseHiredApplicantsModal
                  }
                />
              </CardBody>
            </Card>
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Results_of_hiring">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

HiringResults.propTypes = {
  cell: PropTypes.any,
}

export default HiringResults
