import React from 'react'
import PropTypes from 'prop-types'
import { useNavigate } from 'react-router-dom'
import { isEmpty } from 'lodash'
import { useSelector } from 'react-redux'
import classnames from 'classnames'
import { Table, Badge, Button } from 'reactstrap'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import { CapitalizeEachWord } from 'functions/CapitalizeEachWord'

const AppliedApplicants = ({ modalData }) => {
  const navigate = useNavigate()

  // the applicant's PDS, Work Experience Sheet and job requirements (existing applicant page)
  const viewPds = applicant =>
    navigate(
      `/personnel-selection/publications/${modalData.vppId}/applicants/${modalData.positionId}/${modalData.itemNumber}/${applicant.applicantId}/${applicant._id}/${applicant.applicantType}`
    )

  // redux state for list of applicants
  const { applicantList, loadingApplicants } = useSelector(state => ({
    applicantList: state.applicants.applicantList,
    loadingApplicants: state.applicants.loading.loadingApplicants,
  }))

  const statusBadge = applicantStatus => {
    return (
      <Badge
        className={classnames('me-2 font-size-12', {
          'bg-warning': applicantStatus === 'For review',
          'bg-success': applicantStatus === 'Qualified',
          'bg-danger': applicantStatus === 'Not qualified',
        })}
      >
        {applicantStatus}
      </Badge>
    )
  }

  return (
    <>
      {loadingApplicants ? (
        <LoadingIndicator />
      ) : (
        <div className="table-responsive">
          <Table className="table mb-0">
            <thead className="thead-light">
              <tr>
                <th>Name</th>
                <th>Status</th>
                <th>Type</th>
                <th className="text-end">Requirements</th>
              </tr>
            </thead>
            <tbody>
              {!isEmpty(applicantList) ? (
                applicantList.map(applicant => {
                  return (
                    <tr key={applicant._id}>
                      <td>{CapitalizeEachWord(applicant.fullName)}</td>
                      <td>{statusBadge(applicant.applicantStatus)}</td>
                      <td className="text-capitalize">
                        {applicant.applicantType}
                      </td>
                      <td className="text-end">
                        <Button
                          color="primary"
                          outline
                          size="sm"
                          onClick={() => viewPds(applicant)}
                        >
                          <i className="bx bx-file me-1"></i>PDS &amp; WES
                        </Button>
                      </td>
                    </tr>
                  )
                })
              ) : (
                <tr>
                  <td colSpan={4} className="text-center text-danger">
                    No Applicants
                  </td>
                </tr>
              )}
            </tbody>
          </Table>
        </div>
      )}
    </>
  )
}

AppliedApplicants.propTypes = {
  modalData: PropTypes.object,
}

export default AppliedApplicants
