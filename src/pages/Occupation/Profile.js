import React, { useContext, useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import classnames from 'classnames'
import {
  Badge,
  Card,
  CardBody,
  Container,
  Nav,
  NavItem,
  NavLink,
} from 'reactstrap'
import { AbilityContext } from 'casl/Can'
import Breadcrumbs from 'components/Common/Breadcrumb'
import { getOccupationsSummary } from 'helpers/backend_helper'
import OccupationalGroup from './OccupationalGroup'
import OccupationDuties from './OccupationDuties'
import PositionsInOccupation from 'pages/Competency/PositionsInOccupation'
import CompetenciesInOccupation from 'pages/Competency/CompetenciesInOccupation'

// the tab screens are the former pages: their own page frame and title are hidden here
import 'styles/custom_gscwd/pages/occupationprofile.scss'

/**
 * Occupation profile: everything about one occupation in one place
 * (formerly Occupations > Positions / Duties and Competency Assignment > Competencies / Positions).
 */
const OccupationProfile = () => {
  const { occupationId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const ability = useContext(AbilityContext)
  const canOccupations = ability.can('access', 'Occupations')
  const canCompetency = ability.can('access', 'Competency')

  const tabs = useMemo(
    () =>
      [
        {
          key: 'positions',
          title: 'Positions',
          icon: 'bx bxs-briefcase',
          hint: 'Positions in this occupation: assign or unassign.',
          allowed: canOccupations,
          count: s => s.positions,
          render: () => <OccupationalGroup />,
        },
        {
          key: 'position-competencies',
          title: 'Position Competencies',
          icon: 'bx bx-slider-alt',
          hint: 'Proficiency levels and functional competencies of each position.',
          allowed: canCompetency,
          count: s => s.positionsWithoutFunctional,
          countColor: 'warning',
          countTitle: 'positions without functional competencies',
          render: () => <PositionsInOccupation />,
        },
        {
          key: 'duties',
          title: 'Duties',
          icon: 'bx bx-task',
          hint: 'The duties pool of this occupation.',
          allowed: canOccupations,
          count: s => s.duties,
          render: () => <OccupationDuties />,
        },
        {
          key: 'functional-competencies',
          title: 'Functional Competencies',
          icon: 'bx bx-list-check',
          hint: 'Functional competencies of this occupation.',
          allowed: canCompetency,
          count: s => s.functionalCompetencies,
          render: () => <CompetenciesInOccupation />,
        },
      ].filter(tab => tab.allowed),
    [canOccupations, canCompetency]
  )

  const requested = searchParams.get('tab')
  const activeTab = tabs.find(t => t.key === requested) || tabs[0]

  // name and counts of the occupation (refreshed when the tab changes)
  const [summary, setSummary] = useState(null)
  useEffect(() => {
    getOccupationsSummary()
      .then(res =>
        setSummary(
          (res?.occupations || []).find(o => o._id === occupationId) || null
        )
      )
      .catch(() => setSummary(null))
  }, [occupationId, activeTab?.key])

  if (!canOccupations && !canCompetency) return <Navigate to="/page-404" />

  return (
    <div className="page-content">
      <Container fluid={true}>
        <Breadcrumbs
          title="Occupations"
          titleUrl="/occupations"
          breadcrumbItem={summary ? summary.occupationName : 'Occupation'}
        />

        <Card className="mb-3">
          <CardBody className="pb-0">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h5 className="mb-0">
                <Link to="/occupations" className="text-muted me-2">
                  <i className="bx bx-arrow-back"></i>
                </Link>
                {summary ? summary.occupationName : ''}
              </h5>
            </div>
            <Nav tabs className="nav-tabs-custom">
              {tabs.map(tab => (
                <NavItem key={tab.key}>
                  <NavLink
                    style={{ cursor: 'pointer' }}
                    className={classnames({
                      active: activeTab && activeTab.key === tab.key,
                    })}
                    onClick={() => setSearchParams({ tab: tab.key })}
                  >
                    <i className={`${tab.icon} me-1`}></i>
                    {tab.title}
                    {summary ? (
                      <Badge
                        color={
                          tab.countColor && tab.count(summary) > 0
                            ? tab.countColor
                            : 'light'
                        }
                        className="ms-2 text-dark"
                        title={tab.countTitle || ''}
                        pill
                      >
                        {tab.count(summary)}
                      </Badge>
                    ) : null}
                  </NavLink>
                </NavItem>
              ))}
            </Nav>
          </CardBody>
        </Card>

        {activeTab ? (
          <>
            <p className="text-muted small mb-2">{activeTab.hint}</p>
            <div className="occupation-profile-tab" key={activeTab.key}>
              {activeTab.render()}
            </div>
          </>
        ) : null}
      </Container>
    </div>
  )
}

export default OccupationProfile
