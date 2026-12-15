import React, { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import {
  Row,
  Col,
  Nav,
  NavItem,
  NavLink,
  TabContent,
  TabPane,
  Button,
  Alert,
} from 'reactstrap'
import classnames from 'classnames'
import * as XLSX from 'xlsx'
import { getLmsTrainingsOfEmployee } from 'helpers/lms_api_helper'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import { DateFormatter } from 'functions/DateFormatter'
import TableBase from 'components/Table/TableBase'
import { useSelector } from 'react-redux'

// e.g. 'leadership/managerial' -> 'Leadership/Managerial'
const capitalizeWords = value =>
  (value || '').replace(/(^|[\s/-])([a-z])/g, (m, p, c) => p + c.toUpperCase())

// 'LMS Training' -> 'Training'; 'Other Training' -> 'Other Training - {Category}'
const sourceLabel = t => {
  if (t.source === 'LMS Training') return 'Training'
  if (t.source === 'Other Training')
    return t.category
      ? `Other Training - ${capitalizeWords(t.category)}`
      : 'Other Training'
  return t.source || ''
}

const LearningAndDevelopment = ({
  employeeId,
  employeeName,
  showPds = true,
}) => {
  const { employeeTrainings, learningDevelopment } = useSelector(state => ({
    employeeTrainings: state.learningDevelopment.employeeTrainings,

    learningDevelopment: state.employee.pds.learningDevelopment,
  }))

  const tableColumns = [
    {
      Header: 'ID',
      accessor: '_id',
      disableGlobalFilter: true,
    },
    {
      Header: 'From',
      accessor: 'from',
      Cell: cell => {
        return <p>{DateFormatter(cell.value, 'MM/DD/YYYY')}</p>
      },
    },
    {
      Header: 'To',
      accessor: 'to',
      Cell: cell => {
        return <p>{DateFormatter(cell.value, 'MM/DD/YYYY') || 'PRESENT'}</p>
      },
    },
    {
      Header: 'Title',
      accessor: 'title',
    },
    {
      Header: 'Conducted By(LSP)',
      accessor: 'conductedBy',
    },
    {
      Header: 'Type',
      accessor: 'type',
    },
    {
      Header: 'Number of Hours',
      accessor: 'numberOfHours',
      align: 'center',
    },
  ]

  const columns = useMemo(() => tableColumns, [])
  const data = useMemo(() => learningDevelopment, [learningDevelopment]) // CHANGE TO employeeTrainings

  // LND: trainings recorded in the LMS
  const [activeTab, setActiveTab] = useState(showPds ? 'pds' : 'lnd')
  const [lndTrainings, setLndTrainings] = useState([])
  const [loadingLnd, setLoadingLnd] = useState(false)
  const [lndError, setLndError] = useState(null)

  useEffect(() => {
    if (!employeeId) return
    setLoadingLnd(true)
    setLndError(null)
    getLmsTrainingsOfEmployee(employeeId)
      .then(res => setLndTrainings(Array.isArray(res) ? res : []))
      .catch(() => setLndError('Unable to load trainings from LMS.'))
      .finally(() => setLoadingLnd(false))
  }, [employeeId])

  const lndColumns = useMemo(
    () => [
      {
        Header: 'From',
        accessor: 'dateFrom',
        Cell: cell => <p>{DateFormatter(cell.value, 'MM/DD/YYYY')}</p>,
      },
      {
        Header: 'To',
        accessor: 'dateTo',
        Cell: cell => <p>{DateFormatter(cell.value, 'MM/DD/YYYY')}</p>,
      },
      { Header: 'Title', accessor: 'title' },
      { Header: 'Conducted By(LSP)', accessor: 'lspName' },
      { Header: 'Type', accessor: 'trainingType' },
      { Header: 'Source', accessor: 'source' },
      { Header: 'Location', accessor: 'location' },
      { Header: 'Number of Hours', accessor: 'numberOfHours', align: 'center' },
    ],
    []
  )
  const lndData = useMemo(
    () =>
      lndTrainings.map(t => ({
        ...t,
        source: sourceLabel(t),
        trainingType: capitalizeWords(t.trainingType),
      })),
    [lndTrainings]
  )

  const exportLnd = () => {
    const rows = lndData.map(t => ({
      From: t.dateFrom ? DateFormatter(t.dateFrom, 'MM/DD/YYYY') : '',
      To: t.dateTo ? DateFormatter(t.dateTo, 'MM/DD/YYYY') : '',
      Title: t.title || '',
      'Conducted By (LSP)': t.lspName || '',
      Type: t.trainingType || '',
      Source: t.source || '',
      'Training Source': t.trainingSource || '',
      Location: t.location || '',
      'Number of Hours': t.numberOfHours ?? '',
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Trainings')
    const name = (employeeName || 'Employee').replace(/[^a-z0-9 ,.-]/gi, '')
    XLSX.writeFile(wb, `${name} - LND Trainings.xlsx`)
  }

  return (
    <React.Fragment>
      <Nav tabs className="nav-tabs-custom mb-3">
        {showPds ? (
          <NavItem>
            <NavLink
              style={{ cursor: 'pointer' }}
              className={classnames({ active: activeTab === 'pds' })}
              onClick={() => setActiveTab('pds')}
            >
              PDS
            </NavLink>
          </NavItem>
        ) : null}
        <NavItem>
          <NavLink
            style={{ cursor: 'pointer' }}
            className={classnames({ active: activeTab === 'lnd' })}
            onClick={() => setActiveTab('lnd')}
          >
            LND
          </NavLink>
        </NavItem>
      </Nav>

      <TabContent activeTab={activeTab}>
        {showPds ? (
          <TabPane tabId="pds">
            <Row>
              <Col>
                <TableBase columns={columns} data={data || []} />
              </Col>
            </Row>
          </TabPane>
        ) : null}
        <TabPane tabId="lnd">
          <Row className="mb-2">
            <Col className="text-end">
              <Button
                color="info"
                size="sm"
                disabled={loadingLnd || lndTrainings.length === 0}
                onClick={exportLnd}
              >
                <i className="fas fa-file-excel me-1"></i> Export
              </Button>
            </Col>
          </Row>
          {lndError ? <Alert color="danger">{lndError}</Alert> : null}
          <Row>
            <Col>
              {loadingLnd ? (
                <LoadingIndicator />
              ) : (
                <TableBase columns={lndColumns} data={lndData} />
              )}
            </Col>
          </Row>
        </TabPane>
      </TabContent>
    </React.Fragment>
  )
}

LearningAndDevelopment.propTypes = {
  employeeId: PropTypes.string,
  employeeName: PropTypes.string,
  showPds: PropTypes.bool,
}

export default LearningAndDevelopment
