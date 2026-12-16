import React from 'react'
import PropTypes from 'prop-types'
import { useSelector } from 'react-redux'
import dayjs from 'dayjs'
import { Row, Col } from 'reactstrap'
import OutlinedBox from 'components/OutlinedBox'

const formatDate = value => (value ? dayjs(value).format('MM/DD/YYYY') : 'N/A')

/** PWD and Solo Parent details of the employee (from employees/details/basic) */
const SpecialGroupsView = ({ className = '' }) => {
  const { info } = useSelector(state => ({
    info: state.employee.employeeBasicInformation || {},
  }))

  return (
    <Row className={className}>
      <Col md={4} className="mt-3">
        <OutlinedBox
          label={'Person with Disability (PWD)'}
          value={info.isPwd ? 'Yes' : 'No'}
        />
      </Col>
      {info.isPwd ? (
        <>
          <Col md={4} className="mt-3">
            <OutlinedBox
              label={'PWD ID Number'}
              value={info.pwdIdNumber || 'N/A'}
            />
          </Col>
          <Col md={4} className="mt-3">
            <OutlinedBox
              label={'PWD ID Expiration Date'}
              value={formatDate(info.pwdIdExpirationDate)}
            />
          </Col>
        </>
      ) : null}
      <Col md={4} className="mt-3">
        <OutlinedBox
          label={'Solo Parent'}
          value={info.isSoloParent ? 'Yes' : 'No'}
        />
      </Col>
      {info.isSoloParent ? (
        <>
          <Col md={4} className="mt-3">
            <OutlinedBox
              label={'Solo Parent ID No.'}
              value={info.soloParentIdNumber || 'N/A'}
            />
          </Col>
          <Col md={2} className="mt-3">
            <OutlinedBox
              label={'Date of Issuance'}
              value={formatDate(info.soloParentIdIssuanceDate)}
            />
          </Col>
          <Col md={2} className="mt-3">
            <OutlinedBox
              label={'Expiry Date'}
              value={formatDate(info.soloParentIdExpirationDate)}
            />
          </Col>
        </>
      ) : null}
    </Row>
  )
}

SpecialGroupsView.propTypes = { className: PropTypes.string }

export default SpecialGroupsView
