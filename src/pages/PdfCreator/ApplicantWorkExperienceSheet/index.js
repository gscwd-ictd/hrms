import React, { useEffect, useMemo, useState } from 'react'
import { Can } from 'casl/Can'
import { Container } from 'reactstrap'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import WesDocument from './WesDocument'
import { Navigate } from 'react-router-dom'
import { shallowEqual, useSelector } from 'react-redux'
import { PDFViewer } from '@react-pdf/renderer'
import { isEmpty } from 'lodash'
import PropTypes from 'prop-types'

/** embedded: only the viewer (inside the applicant requirements page) */
const ApplicantWorkExperienceSheetPdf = ({ embedded }) => {
  const [applicantFullName, setApplicantFullName] = useState('')

  // Redux state for loading applicant work experience sheet
  const { personalInfo, applicantWes, isLoading } = useSelector(state => ({
    personalInfo: state.applicants.pds.personalInfo,
    applicantWes: state.applicants.wes,
    isLoading: state.applicants.loading.laodingApplicantWes,
  }),
    shallowEqual
  )

  // the PDF is generated once per WES data, not on every re-render
  const pdfViewer = useMemo(
    () => (
      <PDFViewer width={'100%'} height={800} showToolbar>
        <WesDocument applicantWes={applicantWes} applicantFullName={applicantFullName} />
      </PDFViewer>
    ),
    [applicantWes, applicantFullName]
  )

  const middleNameStr = mName => {
    if (mName === '' || mName === 'N/A' || mName === null) {
      return ''
    } else {
      return `${mName[0]}.`
    }
  }

  const nameExtStr = nExt => {
    if (nExt === '' || nExt === 'N/A' || nExt === null) {
      return ''
    } else {
      return `, ${nExt}`
    }
  }

  useEffect(() => {
    if (!isEmpty(personalInfo)) {
      const strFullName = `${personalInfo?.firstName || ''} ${middleNameStr(
        personalInfo?.middleName
      )} ${personalInfo?.lastName || ''} ${nameExtStr(
        personalInfo?.nameExtension
      )}`

      setApplicantFullName(strFullName)
    }
  }, [personalInfo])

  if (embedded) return isLoading ? <LoadingIndicator /> : pdfViewer

  return (
    <React.Fragment>
      <Can I="access" this="Personnel_selection">
        <div className="page-content pt-3">
          <Container fluid={true}>
            {isLoading ? (
              <LoadingIndicator />
            ) : (
              pdfViewer
            )}
          </Container>
        </div>
      </Can>

      <Can not I="access" this="Personnel_selection">
        <Navigate to="/page-404" />
      </Can>
    </React.Fragment>
  )
}

ApplicantWorkExperienceSheetPdf.propTypes = {
  embedded: PropTypes.bool,
}

export default ApplicantWorkExperienceSheetPdf
