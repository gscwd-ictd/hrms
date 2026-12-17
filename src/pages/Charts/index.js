import React, { useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'
import Select from 'react-select'
import { Can } from 'casl/Can'
import { Navigate } from 'react-router-dom'
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  CardTitle,
  Button,
  Label,
  Table,
  Badge,
  ButtonGroup,
} from 'reactstrap'
import { Bar, Doughnut } from 'react-chartjs-2'
import { Chart, registerables } from 'chart.js'
import Breadcrumb from 'components/Common/Breadcrumb'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import {
  getChartsOrgOptions,
  getSexDisaggregatedData,
} from 'helpers/backend_helper'

Chart.register(...registerables)

const MALE = 'rgba(57, 157, 253, 0.85)'
const FEMALE = 'rgba(245, 59, 102, 0.85)'

/** long labels on two or more lines (chart axis) */
const wrapLabel = (label, width = 32) => {
  const words = String(label || '').split(' ')
  const lines = []
  words.forEach(word => {
    const last = lines[lines.length - 1]
    if (last && `${last} ${word}`.length <= width)
      lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  })
  return lines.length > 1 ? lines : label
}

const percent = (part, whole) =>
  whole ? `${((part / whole) * 100).toFixed(1)}%` : '0.0%'

/** male / female stacked bar chart of breakdown rows; onSelect(row) when a bar is clicked */
const SexBarChart = ({ rows, horizontal, onSelect, height }) => {
  const data = {
    labels: rows.map(r => wrapLabel(r.label)),
    datasets: [
      { label: 'Male', backgroundColor: MALE, data: rows.map(r => r.male) },
      {
        label: 'Female',
        backgroundColor: FEMALE,
        data: rows.map(r => r.female),
      },
    ],
  }
  const options = {
    indexAxis: horizontal ? 'y' : 'x',
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'top' },
      tooltip: {
        callbacks: {
          footer: items => {
            const row = rows[items[0].dataIndex]
            return row
              ? `Total: ${row.total}  |  Female: ${percent(
                  row.female,
                  row.total
                )}`
              : ''
          },
        },
      },
    },
    scales: {
      x: { stacked: true, ticks: { precision: 0 } },
      y: { stacked: true, ticks: { precision: 0 } },
    },
    onClick: (event, elements) => {
      if (onSelect && elements.length) onSelect(rows[elements[0].index])
    },
    onHover: (event, elements) => {
      if (event?.native?.target)
        event.native.target.style.cursor =
          onSelect && elements.length ? 'pointer' : 'default'
    },
  }
  return (
    <div style={{ height: height || 300 }}>
      <Bar data={data} options={options} />
    </div>
  )
}
SexBarChart.propTypes = {
  rows: PropTypes.array,
  horizontal: PropTypes.bool,
  onSelect: PropTypes.func,
  height: PropTypes.number,
}

/** male / female / total / % female table of breakdown rows */
const SexTable = ({ rows, total, firstHeader }) => (
  <Table size="sm" className="mb-0 mt-3 align-middle" responsive>
    <thead className="table-light">
      <tr>
        <th>{firstHeader}</th>
        <th className="text-end">Male</th>
        <th className="text-end">Female</th>
        <th className="text-end">Total</th>
        <th className="text-end">% Male</th>
        <th className="text-end">% Female</th>
      </tr>
    </thead>
    <tbody>
      {rows.map(row => (
        <tr key={row.key}>
          <td>{row.label}</td>
          <td className="text-end">{row.male}</td>
          <td className="text-end">{row.female}</td>
          <td className="text-end fw-semibold">{row.total}</td>
          <td className="text-end">{percent(row.male, row.total)}</td>
          <td className="text-end">{percent(row.female, row.total)}</td>
        </tr>
      ))}
      {total ? (
        <tr className="fw-bold">
          <td>Total</td>
          <td className="text-end">{total.male}</td>
          <td className="text-end">{total.female}</td>
          <td className="text-end">{total.total}</td>
          <td className="text-end">{percent(total.male, total.total)}</td>
          <td className="text-end">{percent(total.female, total.total)}</td>
        </tr>
      ) : null}
    </tbody>
  </Table>
)
SexTable.propTypes = {
  rows: PropTypes.array,
  total: PropTypes.object,
  firstHeader: PropTypes.string,
}

const ChartCard = ({ title, subtitle, actions, children }) => (
  <Card className="h-100">
    <CardBody>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2">
        <CardTitle className="mb-1">{title}</CardTitle>
        {actions}
      </div>
      {subtitle ? <p className="text-muted small mb-3">{subtitle}</p> : null}
      {children}
    </CardBody>
  </Card>
)
ChartCard.propTypes = {
  title: PropTypes.string,
  subtitle: PropTypes.string,
  actions: PropTypes.node,
  children: PropTypes.node,
}

/** Charts: sex-disaggregated personnel data, for all personnel or an office / department / division */
const Charts = () => {
  const [orgOptions, setOrgOptions] = useState([])
  const [office, setOffice] = useState(null)
  const [department, setDepartment] = useState(null)
  const [division, setDivision] = useState(null)

  const [report, setReport] = useState(null)
  // "By Office" chart: the next level down (click to drill) or the whole selection by office / department / division
  const [groupBy, setGroupBy] = useState('next')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    getChartsOrgOptions()
      .then(res => setOrgOptions(Array.isArray(res) ? res : []))
      .catch(() => setOrgOptions([]))
  }, [])

  useEffect(() => {
    setLoading(true)
    setError(null)
    getSexDisaggregatedData({
      officeId: office?.value,
      departmentId: department?.value,
      divisionId: division?.value,
    })
      .then(res => setReport(res))
      .catch(err =>
        setError(
          err?.response?.data?.message ||
            'Error: Failed to retrieve the sex-disaggregated data'
        )
      )
      .finally(() => setLoading(false))
  }, [office, department, division])

  const officeList = useMemo(
    () => orgOptions.map(o => ({ value: o._id, label: o.name, raw: o })),
    [orgOptions]
  )
  const departmentList = useMemo(
    () =>
      (office?.raw?.departments || []).map(d => ({
        value: d._id,
        label: d.name,
        raw: d,
      })),
    [office]
  )
  const divisionList = useMemo(
    () =>
      (department?.raw?.divisions || []).map(v => ({
        value: v._id,
        label: v.name,
        raw: v,
      })),
    [department]
  )

  const selectOffice = option => {
    setOffice(option)
    setDepartment(null)
    setDivision(null)
  }
  const selectDepartment = option => {
    setDepartment(option)
    setDivision(null)
  }

  // click on a bar of the units chart: go one level down
  const drillDown = row => {
    if (!row || ['none', 'direct'].includes(row.key)) return
    const level = report?.scope?.level
    if (level === 'all') {
      const option = officeList.find(o => o.value === row.key)
      if (option) selectOffice(option)
    } else if (level === 'office') {
      const option = departmentList.find(d => d.value === row.key)
      if (option) selectDepartment(option)
    } else if (level === 'department') {
      const option = divisionList.find(v => v.value === row.key)
      if (option) setDivision(option)
    }
  }

  const unitLabel = {
    all: 'Office',
    office: 'Department',
    department: 'Division',
  }[report?.scope?.level]

  const groupLabel =
    { office: 'Office', department: 'Department', division: 'Division' }[
      groupBy
    ] || unitLabel
  const groupRows =
    groupBy !== 'next' && report?.byUnit
      ? report.byUnit[groupBy]
      : report?.orgUnits || []
  const groupByButtons = report?.byUnit ? (
    <ButtonGroup size="sm">
      {[
        ['next', `Next level${unitLabel ? ` (${unitLabel})` : ''}`],
        ['office', 'Office'],
        ['department', 'Department'],
        ['division', 'Division'],
      ].map(([key, label]) => (
        <Button
          key={key}
          color="primary"
          outline={groupBy !== key}
          onClick={() => setGroupBy(key)}
        >
          {label}
        </Button>
      ))}
    </ButtonGroup>
  ) : null

  /** all breakdowns of the selection as a CSV file (opens in Excel) */
  const downloadCsv = () => {
    if (!report) return
    const lines = [
      ['GENERAL SANTOS CITY WATER DISTRICT'],
      ['SEX-DISAGGREGATED DATA OF PERSONNEL'],
      [`Scope: ${report.scope.name}`],
      [`As of: ${dayjs(report.asOf).format('MMMM D, YYYY')}`],
      [],
    ]
    const section = (title, rows, header) => {
      lines.push([title])
      lines.push([header, 'Male', 'Female', 'Total', '% Male', '% Female'])
      rows.forEach(r =>
        lines.push([
          r.label,
          r.male,
          r.female,
          r.total,
          percent(r.male, r.total),
          percent(r.female, r.total),
        ])
      )
      lines.push([
        'Total',
        report.total.male,
        report.total.female,
        report.total.total,
        percent(report.total.male, report.total.total),
        percent(report.total.female, report.total.total),
      ])
      lines.push([])
    }
    if (groupLabel && groupRows.length)
      section(`By ${groupLabel}`, groupRows, groupLabel)
    section('By Position Level', report.positionLevel, 'Position Level')
    section(
      'By Nature of Appointment',
      report.natureOfAppointment,
      'Nature of Appointment'
    )
    const plainSection = (title, rows, header) => {
      lines.push([title])
      lines.push([header, 'Male', 'Female', 'Total', '% Male', '% Female'])
      rows.forEach(r =>
        lines.push([
          r.label,
          r.male,
          r.female,
          r.total,
          percent(r.male, r.total),
          percent(r.female, r.total),
        ])
      )
      lines.push([])
    }
    plainSection(
      'Managerial Positions: Held and Officers-in-Charge',
      report.managerialLeadership || [],
      'Managerial Positions'
    )
    plainSection(
      'Officers-in-Charge of Managerial Positions',
      report.oicManagerial || [],
      'OIC Position'
    )
    if ((report.oicList || []).length) {
      lines.push(['List of Officers-in-Charge'])
      lines.push([
        'Name',
        'OIC Position',
        'Office / Department / Division',
        'Sex',
      ])
      report.oicList.forEach(o =>
        lines.push([o.employeeName, o.oicPosition, o.oicOrgName, o.sex])
      )
      lines.push([])
    }
    section('By Age Bracket', report.ageBracket, 'Age Bracket')
    section('By Civil Status', report.civilStatus, 'Civil Status')
    if (report.specialGroups) {
      section('PWD and Solo Parents', report.specialGroups, 'Group')
      if (report.indigenousGroups?.length)
        section(
          'Indigenous Peoples',
          report.indigenousGroups,
          'Indigenous Group'
        )
    }
    lines.push([`Basis: ${report.basis}`])
    const csv = lines
      .map(cells =>
        cells.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\r\n')
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Sex-Disaggregated Data - ${report.scope.name} - ${report.asOf}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)
  }

  const total = report?.total

  return (
    <React.Fragment>
      <Can I="access" this="Hrms_charts">
        <div className="page-content">
          <Container fluid={true}>
            <Breadcrumb
              title="Dashboard"
              titleUrl="/"
              breadcrumbItem="Charts"
            />

            {error ? (
              <ToastrNotification toastType={'error'} notifMessage={error} />
            ) : null}

            {/* Filters */}
            <Card>
              <CardBody>
                <Row className="g-3 align-items-end">
                  <Col lg={3} md={6}>
                    <Label>Office</Label>
                    <Select
                      isClearable
                      placeholder="All offices"
                      options={officeList}
                      value={office}
                      onChange={selectOffice}
                    />
                  </Col>
                  <Col lg={3} md={6}>
                    <Label>Department</Label>
                    <Select
                      isClearable
                      placeholder={
                        office ? 'All departments' : 'Select an office first'
                      }
                      options={departmentList}
                      value={department}
                      onChange={selectDepartment}
                      isDisabled={!office || departmentList.length === 0}
                    />
                  </Col>
                  <Col lg={3} md={6}>
                    <Label>Division</Label>
                    <Select
                      isClearable
                      placeholder={
                        department
                          ? 'All divisions'
                          : 'Select a department first'
                      }
                      options={divisionList}
                      value={division}
                      onChange={setDivision}
                      isDisabled={!department || divisionList.length === 0}
                    />
                  </Col>
                  <Col lg={3} md={6} className="d-flex gap-2">
                    <Button
                      color="light"
                      onClick={() => selectOffice(null)}
                      disabled={!office}
                    >
                      <i className="bx bx-reset me-1"></i>Reset
                    </Button>
                    <Button
                      color="success"
                      onClick={downloadCsv}
                      disabled={!report}
                    >
                      <i className="bx bx-download me-1"></i>Download (Excel)
                    </Button>
                  </Col>
                </Row>
                {report ? (
                  <p className="text-muted small mb-0 mt-3">
                    <b>{report.scope.name}</b> · as of{' '}
                    {dayjs(report.asOf).format('MMMM D, YYYY')} · {report.basis}
                    {unitLabel
                      ? ' Click a bar in the first chart to see the units under it.'
                      : ''}
                  </p>
                ) : null}
              </CardBody>
            </Card>

            {loading && !report ? <LoadingIndicator /> : null}

            {report ? (
              <div style={{ opacity: loading ? 0.5 : 1 }}>
                {/* Totals */}
                <Row>
                  <Col md={3}>
                    <Card>
                      <CardBody>
                        <p className="text-muted mb-1">Total Personnel</p>
                        <h3 className="mb-0">{total.total}</h3>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card>
                      <CardBody>
                        <p className="text-muted mb-1">Male</p>
                        <h3 className="mb-0" style={{ color: MALE }}>
                          {total.male}{' '}
                          <small className="text-muted fs-6">
                            {percent(total.male, total.total)}
                          </small>
                        </h3>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card>
                      <CardBody>
                        <p className="text-muted mb-1">Female</p>
                        <h3 className="mb-0" style={{ color: FEMALE }}>
                          {total.female}{' '}
                          <small className="text-muted fs-6">
                            {percent(total.female, total.total)}
                          </small>
                        </h3>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col md={3}>
                    <Card>
                      <CardBody>
                        <p className="text-muted mb-1">
                          Female in Managerial Positions
                        </p>
                        {(() => {
                          const managerial = report.positionLevel.find(
                            r => r.key === 'managerial'
                          )
                          const oic = (report.managerialLeadership || []).find(
                            r => r.key === 'oic'
                          )
                          return (
                            <>
                              <h3 className="mb-0">
                                {managerial ? managerial.female : 0}
                                <small className="text-muted fs-6">
                                  {' '}
                                  of {managerial ? managerial.total : 0} (
                                  {percent(
                                    managerial ? managerial.female : 0,
                                    managerial ? managerial.total : 0
                                  )}
                                  )
                                </small>
                              </h3>
                              <p className="text-muted small mb-0">
                                OIC: {oic ? oic.female : 0} female of{' '}
                                {oic ? oic.total : 0}
                              </p>
                            </>
                          )
                        })()}
                      </CardBody>
                    </Card>
                  </Col>
                </Row>
                {total.unspecified > 0 ? (
                  <p className="text-warning small">
                    <Badge color="warning" className="me-1">
                      {total.unspecified}
                    </Badge>
                    employee/s have no sex in their Employee Portal profile and
                    are counted in the totals only.
                  </p>
                ) : null}

                <Row className="g-3 mb-3">
                  <Col lg={4}>
                    <ChartCard
                      title="Sex Distribution"
                      subtitle={report.scope.name}
                    >
                      <div style={{ height: 300 }}>
                        <Doughnut
                          data={{
                            labels: ['Male', 'Female'],
                            datasets: [
                              {
                                data: [total.male, total.female],
                                backgroundColor: [MALE, FEMALE],
                              },
                            ],
                          }}
                          options={{
                            maintainAspectRatio: false,
                            plugins: {
                              legend: { position: 'bottom' },
                              tooltip: {
                                callbacks: {
                                  label: item =>
                                    `${item.label}: ${item.raw} (${percent(
                                      item.raw,
                                      total.total
                                    )})`,
                                },
                              },
                            },
                          }}
                        />
                      </div>
                    </ChartCard>
                  </Col>
                  <Col lg={8}>
                    {groupLabel && groupRows.length ? (
                      <ChartCard
                        title={`By ${groupLabel}`}
                        subtitle={
                          groupBy === 'next'
                            ? 'Click a bar to see the units under it.'
                            : `Everyone in this selection, by the ${groupLabel.toLowerCase()} of their position.`
                        }
                        actions={groupByButtons}
                      >
                        <SexBarChart
                          rows={groupRows}
                          horizontal
                          onSelect={groupBy === 'next' ? drillDown : undefined}
                          height={Math.max(300, groupRows.length * 55)}
                        />
                      </ChartCard>
                    ) : (
                      <ChartCard
                        title="By Position Level"
                        subtitle="First Level SG 1-10, Second Level SG 11-23, Managerial SG 24 and up"
                      >
                        <SexBarChart rows={report.positionLevel} />
                      </ChartCard>
                    )}
                  </Col>
                </Row>

                {groupLabel && groupRows.length ? (
                  <Card>
                    <CardBody>
                      <CardTitle>By {groupLabel}</CardTitle>
                      <SexTable
                        rows={groupRows}
                        total={total}
                        firstHeader={groupLabel}
                      />
                    </CardBody>
                  </Card>
                ) : null}

                <Row className="g-3 mb-3">
                  {groupLabel && groupRows.length ? (
                    <Col lg={6}>
                      <ChartCard
                        title="By Position Level"
                        subtitle="First Level SG 1-10, Second Level SG 11-23, Managerial SG 24 and up"
                      >
                        <SexBarChart rows={report.positionLevel} />
                        <SexTable
                          rows={report.positionLevel}
                          firstHeader="Position Level"
                        />
                      </ChartCard>
                    </Col>
                  ) : (
                    <Col lg={6}>
                      <ChartCard title="By Position Level">
                        <SexTable
                          rows={report.positionLevel}
                          total={total}
                          firstHeader="Position Level"
                        />
                      </ChartCard>
                    </Col>
                  )}
                  <Col lg={6}>
                    <ChartCard title="By Nature of Appointment">
                      <SexBarChart rows={report.natureOfAppointment} />
                      <SexTable
                        rows={report.natureOfAppointment}
                        firstHeader="Nature of Appointment"
                      />
                    </ChartCard>
                  </Col>
                  <Col lg={6}>
                    <ChartCard
                      title="Managerial Positions: Held and OIC"
                      subtitle="Held: SG 24 and up. OIC: officers-in-charge of General Manager, AGM, Department and Division Manager positions (counted in the unit they are OIC of)"
                    >
                      <SexBarChart rows={report.managerialLeadership || []} />
                      <SexTable
                        rows={report.managerialLeadership || []}
                        firstHeader="Managerial Positions"
                      />
                    </ChartCard>
                  </Col>
                  <Col lg={6}>
                    <ChartCard
                      title="OIC Managerial Positions"
                      subtitle="Officers-in-charge by position, women and men"
                    >
                      {(report.oicManagerial || []).length ? (
                        <>
                          <SexBarChart rows={report.oicManagerial} />
                          <SexTable
                            rows={report.oicManagerial}
                            firstHeader="OIC Position"
                          />
                          <Table size="sm" className="mb-0 mt-3" responsive>
                            <thead className="table-light">
                              <tr>
                                <th>Officer-in-Charge</th>
                                <th>OIC Position</th>
                                <th>Of</th>
                                <th>Sex</th>
                              </tr>
                            </thead>
                            <tbody>
                              {report.oicList.map(o => (
                                <tr key={`${o.employeeName}-${o.oicOrgName}`}>
                                  <td>{o.employeeName}</td>
                                  <td>{o.oicPosition}</td>
                                  <td>{o.oicOrgName}</td>
                                  <td>
                                    <Badge
                                      style={{
                                        backgroundColor:
                                          o.sex === 'Female' ? FEMALE : MALE,
                                      }}
                                    >
                                      {o.sex}
                                    </Badge>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </Table>
                        </>
                      ) : (
                        <p className="text-muted mb-0">
                          No officer-in-charge in this selection.
                        </p>
                      )}
                    </ChartCard>
                  </Col>
                  <Col lg={6}>
                    <ChartCard
                      title="By Age Bracket"
                      subtitle="Age as of today, from the birth date in the Employee Portal"
                    >
                      <SexBarChart rows={report.ageBracket} />
                      <SexTable
                        rows={report.ageBracket}
                        firstHeader="Age Bracket"
                      />
                    </ChartCard>
                  </Col>
                  <Col lg={6}>
                    <ChartCard
                      title="By Civil Status"
                      subtitle="From the Personal Data Sheet (Job Order: employee basic details)"
                    >
                      <SexBarChart rows={report.civilStatus} />
                      <SexTable
                        rows={report.civilStatus}
                        firstHeader="Civil Status"
                      />
                    </ChartCard>
                  </Col>
                  {report.specialGroups ? (
                    <Col lg={6}>
                      <ChartCard
                        title="PWD and Solo Parents"
                        subtitle="From the Personal Data Sheet (question 40). An employee can be both."
                      >
                        <SexBarChart rows={report.specialGroups} />
                        <SexTable
                          rows={report.specialGroups}
                          firstHeader="Group"
                        />
                      </ChartCard>
                    </Col>
                  ) : null}
                  {report.indigenousGroups ? (
                    <Col lg={6}>
                      <ChartCard
                        title="Indigenous Peoples"
                        subtitle="From the Personal Data Sheet (question 40a). Same group spelled differently is counted once."
                      >
                        {report.indigenousGroups.length ? (
                          <>
                            <SexBarChart rows={report.indigenousGroups} />
                            <SexTable
                              rows={report.indigenousGroups}
                              firstHeader="Indigenous Group"
                            />
                          </>
                        ) : (
                          <p className="text-muted mb-0">
                            No member of an indigenous group in this selection.
                          </p>
                        )}
                      </ChartCard>
                    </Col>
                  ) : null}
                </Row>
              </div>
            ) : null}
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Hrms_charts">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

export default Charts
