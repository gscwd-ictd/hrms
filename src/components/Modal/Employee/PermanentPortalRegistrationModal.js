import React, { useEffect, useState } from 'react'
import { isEmpty } from 'lodash'
import PropTypes from 'prop-types'
import dayjs from 'dayjs'
import Select from 'react-select'
import { listOfRestDays } from 'constants/selectInputs'

import { useDispatch, useSelector } from 'react-redux'
import { fetchSchedules, fetchEmployeeList } from 'store/actions'
import {
  getAcceptedApplicantsForPermanent,
  postRegisterPermanentEmployee,
  getNextCasualJobOrderEmployeeNo,
  getDefaultCasualJobOrderEmail,
} from 'helpers/backend_helper'

import {
  Button,
  Col,
  FormGroup,
  Row,
  Alert,
  Form,
  Label,
  Input,
  FormFeedback,
  FormText,
  Badge,
  Table,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
} from 'reactstrap'
import ToastrNotification from 'components/Notifications/ToastrNotification'

import * as Yup from 'yup'
import { useFormik } from 'formik'
import { refreshPendingCounts } from 'functions/PendingCounts'

// import scss
import 'styles/custom_gscwd/pages/employeeassignment.scss'

const SectionTitle = ({ title }) => (
  <div className="d-flex align-items-center mt-3 mb-2">
    <span className="text-uppercase fw-semibold text-muted small me-2">
      {title}
    </span>
    <hr className="flex-grow-1 my-0" />
  </div>
)
SectionTitle.propTypes = { title: PropTypes.string }

const selectStyles = invalid => ({
  control: styles => ({
    ...styles,
    borderColor: invalid ? 'red' : styles.borderColor,
    '&:hover': { borderColor: invalid ? 'red' : styles.borderColor },
  }),
})

const formatTime = time =>
  time ? dayjs(`2000-01-01 ${time}`).format('hh:mm A') : '--'

const toEmailLocal = v =>
  (v || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')

/**
 * Register Permanent Employee: an applicant who accepted a permanent position.
 * Existing employee: new position (approved NOSA); the schedule stays as it is.
 * New employee: Employee No., Employee Portal account (credentials .txt), schedule, leave credits, PDS.
 */
const PermanentPortalRegistrationModal = props => {
  const { showAddPerm, handleCloseAddPerm } = props
  const dispatch = useDispatch()

  const [applicants, setApplicants] = useState([])
  const [loadingApplicants, setLoadingApplicants] = useState(false)
  const [errorApplicants, setErrorApplicants] = useState(null)
  const [selectedApplicant, setSelectedApplicant] = useState(null)
  const [selectedSchedule, setSelectedSchedule] = useState(null)
  const [selectedRestDays, setSelectedRestDays] = useState([])
  const [nextEmployeeNo, setNextEmployeeNo] = useState(null)

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [registered, setRegistered] = useState(null)
  const [registeredApplicant, setRegisteredApplicant] = useState(null)
  const [credentialsDownloaded, setCredentialsDownloaded] = useState(false)
  const [mustDownloadWarning, setMustDownloadWarning] = useState(false)
  const [emailEdited, setEmailEdited] = useState(false)
  const [defaultEmailTaken, setDefaultEmailTaken] = useState(false)

  const applicant = selectedApplicant ? selectedApplicant.value : null
  const isNewEmployee = !!applicant && !applicant.isExistingEmployee

  const { schedules, loadingSchedules } = useSelector(state => ({
    schedules: state.schedules.schedules,
    loadingSchedules: state.schedules.isLoading,
  }))

  const loadApplicants = () => {
    setLoadingApplicants(true)
    setErrorApplicants(null)
    getAcceptedApplicantsForPermanent()
      .then(res => setApplicants(Array.isArray(res) ? res : []))
      .catch(() => {
        setApplicants([])
        setErrorApplicants('Error: Failed to retrieve applicants')
      })
      .finally(() => setLoadingApplicants(false))
  }

  const loadNextEmployeeNo = () =>
    getNextCasualJobOrderEmployeeNo()
      .then(res => setNextEmployeeNo(res?.nextEmployeeNo ?? null))
      .catch(() => setNextEmployeeNo(null))

  const formik = useFormik({
    enableReinitialize: false,
    initialValues: {
      postingApplicantId: '',
      email: '',
      scheduleId: '',
      scheduleDateFrom: '',
      scheduleDateTo: '',
      restDays: [],
    },
    // validated in handleSubmit (schedule and email only for a new employee)
    onSubmit: values => {
      const payload = { postingApplicantId: values.postingApplicantId }
      if (isNewEmployee) {
        payload.email = values.email.trim().toLowerCase()
        payload.scheduleId = values.scheduleId
        payload.scheduleDateFrom = values.scheduleDateFrom
        payload.scheduleDateTo = values.scheduleDateTo
        payload.restDays = values.restDays
      }
      setSubmitting(true)
      setSubmitError(null)
      postRegisterPermanentEmployee(payload)
        .then(res => {
          refreshPendingCounts()
          setRegistered(res)
          setRegisteredApplicant(applicant)
          setCredentialsDownloaded(false)
          setSelectedApplicant(null)
          setSelectedSchedule(null)
          setSelectedRestDays([])
          formik.resetForm()
          dispatch(fetchEmployeeList())
          loadApplicants()
          loadNextEmployeeNo()
        })
        .catch(err =>
          setSubmitError(
            err?.response?.data?.message ||
              err?.message ||
              'Registration failed. Please try again.'
          )
        )
        .finally(() => setSubmitting(false))
    },
  })

  const handleSubmit = async e => {
    e.preventDefault()
    const schema = Yup.object().shape({
      postingApplicantId: Yup.string().required('Please select an applicant'),
      ...(isNewEmployee
        ? {
            email: Yup.string()
              .email('Please enter a valid email')
              .required('Please enter the email (Employee Portal login)'),
            scheduleId: Yup.string().required('Please select a schedule'),
            scheduleDateFrom: Yup.string().required('Required'),
            scheduleDateTo: Yup.string()
              .required('Required')
              .test(
                'after-start',
                'Must not be before the start',
                function (value) {
                  const { scheduleDateFrom } = this.parent
                  return (
                    !value || !scheduleDateFrom || value >= scheduleDateFrom
                  )
                }
              ),
            restDays: Yup.array().min(2, 'Select at least 2 rest days'),
          }
        : {}),
    })
    const touched = Object.keys(formik.initialValues).reduce(
      (all, key) => ({ ...all, [key]: true }),
      {}
    )
    formik.setTouched(touched, false)
    try {
      await schema.validate(formik.values, { abortEarly: false })
      formik.setErrors({})
      formik.submitForm()
    } catch (validation) {
      const errors = {}
      ;(validation.inner || []).forEach(item => {
        if (item.path && !errors[item.path]) errors[item.path] = item.message
      })
      formik.setErrors(errors)
    }
  }

  // load options when the modal opens; reset when it closes
  useEffect(() => {
    if (showAddPerm) {
      loadApplicants()
      loadNextEmployeeNo()
      dispatch(fetchSchedules())
    } else {
      formik.resetForm()
      setSelectedApplicant(null)
      setSelectedSchedule(null)
      setSelectedRestDays([])
      setSubmitError(null)
      setRegistered(null)
      setRegisteredApplicant(null)
      setCredentialsDownloaded(false)
      setMustDownloadWarning(false)
      setEmailEdited(false)
      setDefaultEmailTaken(false)
    }
  }, [showAddPerm])

  // default office email of a new employee: firstName + lastName + nameExtension @gscwd.com
  // (middle initial added by the server when taken). Follows the applicant until HR types an email.
  useEffect(() => {
    if (!isNewEmployee || emailEdited) return
    const { firstName, middleName, lastName, nameExtension } = applicant
    const extension =
      nameExtension && nameExtension.trim().toUpperCase() !== 'N/A'
        ? nameExtension
        : ''
    const local = [firstName, lastName, extension].map(toEmailLocal).join('')
    formik.setFieldValue('email', local ? `${local}@gscwd.com` : '')
    setDefaultEmailTaken(false)
    let cancelled = false
    getDefaultCasualJobOrderEmail({
      firstName: firstName || '',
      middleName: middleName || '',
      lastName: lastName || '',
      nameExtension: extension,
    })
      .then(res => {
        if (cancelled || !res?.email) return
        formik.setFieldValue('email', res.email)
        setDefaultEmailTaken(!!res.taken)
      })
      .catch(() => null)
    return () => {
      cancelled = true
    }
  }, [applicant ? applicant.postingApplicantId : null, emailEdited])

  const handleSelectedApplicant = option => {
    setSelectedApplicant(option)
    setEmailEdited(false)
    setSubmitError(null)
    formik.setFieldValue('postingApplicantId', option.value.postingApplicantId)
    // schedule range: effectivity date to the end of that year
    const from = option.value.effectivityDate || dayjs().format('YYYY-MM-DD')
    formik.setFieldValue('scheduleDateFrom', from)
    formik.setFieldValue(
      'scheduleDateTo',
      dayjs(from).endOf('year').format('YYYY-MM-DD')
    )
  }

  const handleSelectedRestDays = options => {
    setSelectedRestDays(options || [])
    formik.setFieldValue(
      'restDays',
      (options || []).map(option => option.value)
    )
  }

  // the credentials file must be downloaded before the modal can be closed (new employee)
  const needsCredentialsDownload =
    !!registered && !!registered.defaultPassword && !credentialsDownloaded

  const handleClose = () => {
    if (needsCredentialsDownload) {
      setMustDownloadWarning(true)
      return
    }
    handleCloseAddPerm()
  }

  const registeredName = registeredApplicant
    ? registeredApplicant.applicantName
    : ''

  // email (webmail) password: '@' + first name + birthday as MMDDYY, lowercase (same as Casual / Job Order)
  const mailPassword = registeredApplicant
    ? `@${(registeredApplicant.firstName || '')
        .toLowerCase()
        .replace(/[\s.'’-]/g, '')}${
        registered && registered.birthDate
          ? dayjs(registered.birthDate).format('MMDDYY')
          : ''
      }`
    : ''

  const downloadCredentials = () => {
    if (!registered) return
    const lines = [
      'GENERAL SANTOS CITY WATER DISTRICT',
      'EMPLOYEE PORTAL CREDENTIALS',
      '',
      `Name            : ${(registeredName || '-').trim()}`,
      `Employee No.    : ${registered.companyId}`,
      `Appointment     : permanent`,
      `Position        : ${registered.position.positionTitle} (${registered.position.itemNumber})`,
      `Effectivity     : ${registered.effectivityDate}`,
      `Portal login    : ${registered.email}`,
      `Default password: ${registered.defaultPassword}`,
      '                  (lowercase, no dash: @ + first name + name extension + employee no.)',
      '',
      'EMAIL (WEBMAIL) CREDENTIALS',
      `Email           : ${registered.email}`,
      `Password        : ${mailPassword}`,
      registered.employeeSchedule
        ? `Schedule        : ${registered.employeeSchedule.schedule} (${registered.employeeSchedule.dateFrom} to ${registered.employeeSchedule.dateTo})`
        : null,
      '',
      'Please change the password after the first login.',
      `Generated: ${dayjs().format('MMMM DD, YYYY hh:mm A')}`,
    ].filter(line => line !== null)
    const blob = new Blob([lines.join('\r\n')], {
      type: 'text/plain;charset=utf-8',
    })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${registered.companyId} - ${(
      registeredName || 'employee'
    ).trim()} credentials.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(link.href)
    setCredentialsDownloaded(true)
    setMustDownloadWarning(false)
  }

  const fieldError = name =>
    formik.touched[name] && formik.errors[name] ? formik.errors[name] : null

  // a field's error goes away once it has a value (errors are set on submit)
  useEffect(() => {
    const filled = {
      postingApplicantId: !!formik.values.postingApplicantId,
      email: !!formik.values.email,
      scheduleId: !!formik.values.scheduleId,
      scheduleDateFrom: !!formik.values.scheduleDateFrom,
      scheduleDateTo: !!formik.values.scheduleDateTo,
      restDays: formik.values.restDays.length >= 2,
    }
    const stale = Object.keys(formik.errors).filter(name => filled[name])
    if (stale.length === 0) return
    const errors = { ...formik.errors }
    stale.forEach(name => delete errors[name])
    formik.setErrors(errors)
  }, [formik.values])

  const currentSchedule = applicant ? applicant.currentSchedule : null

  return (
    <>
      <Modal isOpen={showAddPerm} toggle={handleClose} size="lg" centered>
        <ModalHeader toggle={handleClose}>
          Register Permanent Employee
          {(!applicant || isNewEmployee) && nextEmployeeNo ? (
            <Badge color="info" className="ms-2 align-middle">
              Next Employee No.: {nextEmployeeNo}
            </Badge>
          ) : null}
        </ModalHeader>

        {submitting ? (
          <Alert
            color="info"
            className="alert-dismissible fade show"
            role="alert"
          >
            <i className="mdi mdi-loading mdi-spin me-2"></i> Sending Request
          </Alert>
        ) : null}
        {submitError ? (
          <ToastrNotification toastType={'error'} notifMessage={submitError} />
        ) : null}
        {errorApplicants ? (
          <ToastrNotification
            toastType={'error'}
            notifMessage={errorApplicants}
          />
        ) : null}

        <ModalBody>
          {/* Result of the last registration */}
          {registered ? (
            <Alert color="success">
              <div className="fw-semibold mb-1">
                {(registeredName || '').trim()} is registered as{' '}
                {registered.position.positionTitle} (
                {registered.position.itemNumber}), effective{' '}
                {dayjs(registered.effectivityDate).format('MMMM D, YYYY')}.
              </div>
              {registered.isExistingEmployee ? (
                <>
                  {registered.previousPosition ? (
                    registered.previousPosition.vacated ? (
                      <div>
                        Previous position{' '}
                        {registered.previousPosition.positionTitle} is now
                        vacant.
                      </div>
                    ) : (
                      <div>
                        Previous position archived as{' '}
                        <b>{registered.previousPosition.itemNumber}</b>; a
                        vacant {registered.previousPosition.duplicateItemNumber}{' '}
                        was created in its place.
                      </div>
                    )
                  ) : null}
                  <div>
                    Overtime on or after the effectivity date with the new
                    salary:{' '}
                    {isEmpty(registered.overtimeAdjustments)
                      ? 'none needed'
                      : `${registered.overtimeAdjustments.length} updated`}
                  </div>
                  {!isEmpty(registered.endedOic) ? (
                    <div>
                      Officer-in-Charge ended:{' '}
                      {registered.endedOic
                        .map(o => `${o.oicPosition} (${o.oicOrgName})`)
                        .join(', ')}
                    </div>
                  ) : null}
                  {registered.endedTemporaryAssignments > 0 ? (
                    <div>
                      Temporary assignment/s set to inactive:{' '}
                      {registered.endedTemporaryAssignments}
                    </div>
                  ) : null}
                </>
              ) : (
                <>
                  <div>
                    Employee No. <b>{registered.companyId}</b> · Portal login{' '}
                    <b>{registered.email}</b>
                  </div>
                  <Button
                    color={credentialsDownloaded ? 'success' : 'primary'}
                    size="sm"
                    className="mt-2"
                    onClick={downloadCredentials}
                  >
                    <i className="bx bx-download me-1"></i>
                    {credentialsDownloaded
                      ? 'Downloaded - download again'
                      : 'Download employee credentials (.txt)'}
                  </Button>
                  {mustDownloadWarning ? (
                    <div className="text-danger small mt-1">
                      Download the employee credentials before closing.
                    </div>
                  ) : null}
                </>
              )}
            </Alert>
          ) : null}

          <Form id="permanentRegistrationForm" onSubmit={handleSubmit}>
            <Row>
              <Col sm={12}>
                <FormGroup>
                  <Label for="postingApplicantId">
                    Applicants (accepted the position)
                  </Label>
                  <Select
                    inputId="postingApplicantId"
                    onChange={handleSelectedApplicant}
                    onBlur={() => formik.setFieldTouched('postingApplicantId')}
                    value={selectedApplicant}
                    getOptionLabel={option =>
                      `${(option.label || '').trim()}  |  ${
                        option.value.itemNumber
                      }  |  ${option.value.positionTitle}  |  ${
                        option.value.isExistingEmployee
                          ? 'Existing employee'
                          : 'New employee'
                      }`
                    }
                    getOptionValue={option => option.value.postingApplicantId}
                    options={applicants}
                    styles={selectStyles(!!fieldError('postingApplicantId'))}
                    isLoading={loadingApplicants}
                    isDisabled={loadingApplicants || submitting}
                    noOptionsMessage={() =>
                      'No accepted applicants waiting for registration'
                    }
                  />
                  <FormFeedback
                    style={{
                      display: fieldError('postingApplicantId')
                        ? 'block'
                        : 'none',
                    }}
                  >
                    {fieldError('postingApplicantId')}
                  </FormFeedback>
                </FormGroup>
              </Col>
            </Row>

            {applicant ? (
              <>
                <SectionTitle title="Position" />
                <Table size="sm" borderless className="mb-0">
                  <tbody>
                    <tr>
                      <td className="text-muted" style={{ width: '30%' }}>
                        Applicant
                      </td>
                      <td>
                        {applicant.applicantName}{' '}
                        <Badge color={isNewEmployee ? 'warning' : 'success'}>
                          {isNewEmployee
                            ? 'New employee'
                            : `Existing employee · ${
                                applicant.companyId || ''
                              }`}
                        </Badge>
                      </td>
                    </tr>
                    <tr>
                      <td className="text-muted">Position</td>
                      <td>
                        {applicant.positionTitle} ({applicant.itemNumber}) · SG{' '}
                        {applicant.salaryGradeLevel}
                      </td>
                    </tr>
                    <tr>
                      <td className="text-muted">Place of assignment</td>
                      <td>{applicant.placeOfAssignment || '-'}</td>
                    </tr>
                    <tr>
                      <td className="text-muted">Effectivity date</td>
                      <td>
                        {applicant.effectivityDate
                          ? dayjs(applicant.effectivityDate).format(
                              'MMMM D, YYYY'
                            )
                          : '-'}
                      </td>
                    </tr>
                    {!isNewEmployee ? (
                      <tr>
                        <td className="text-muted">Current position</td>
                        <td>
                          {applicant.currentPositionTitle
                            ? `${applicant.currentPositionTitle}${
                                applicant.currentItemNumber
                                  ? ` (${applicant.currentItemNumber})`
                                  : ''
                              }`
                            : '-'}
                          {applicant.currentItemNumber &&
                          applicant.currentNatureOfAppointment ===
                            'permanent' ? (
                            <FormText className="d-block">
                              Will be archived as {applicant.currentItemNumber}*
                              and a vacant {applicant.currentItemNumber} will
                              take its place.
                            </FormText>
                          ) : null}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </Table>

                <SectionTitle title="Schedule details" />
                {!isNewEmployee ? (
                  currentSchedule ? (
                    <Table size="sm" borderless className="mb-0">
                      <tbody>
                        <tr>
                          <td className="text-muted" style={{ width: '30%' }}>
                            Current schedule
                          </td>
                          <td>
                            {currentSchedule.scheduleName}
                            {currentSchedule.scheduleBase
                              ? ` · ${currentSchedule.scheduleBase}`
                              : ''}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted">Time</td>
                          <td>
                            {formatTime(currentSchedule.timeIn)} -{' '}
                            {formatTime(currentSchedule.timeOut)}
                            {currentSchedule.lunchOut
                              ? ` (lunch ${formatTime(
                                  currentSchedule.lunchOut
                                )} - ${formatTime(currentSchedule.lunchIn)})`
                              : ''}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted">Range</td>
                          <td>
                            {currentSchedule.dateFrom || '-'} to{' '}
                            {currentSchedule.dateTo || '-'}
                          </td>
                        </tr>
                        <tr>
                          <td className="text-muted">Rest days</td>
                          <td>{currentSchedule.restDaysNames || '-'}</td>
                        </tr>
                      </tbody>
                    </Table>
                  ) : (
                    <p className="text-muted mb-0">
                      No schedule found for this employee. Set it in Employee
                      Monitoring.
                    </p>
                  )
                ) : (
                  <>
                    <Row>
                      <Col sm={6}>
                        <FormGroup>
                          <Label>Schedule Range</Label>
                          <div className="d-flex align-items-center">
                            <Input
                              type="date"
                              name="scheduleDateFrom"
                              value={formik.values.scheduleDateFrom}
                              onChange={formik.handleChange}
                              invalid={!!fieldError('scheduleDateFrom')}
                            />
                            <span className="mx-2">to</span>
                            <Input
                              type="date"
                              name="scheduleDateTo"
                              value={formik.values.scheduleDateTo}
                              onChange={formik.handleChange}
                              invalid={!!fieldError('scheduleDateTo')}
                            />
                          </div>
                          <FormFeedback
                            style={{
                              display:
                                fieldError('scheduleDateFrom') ||
                                fieldError('scheduleDateTo')
                                  ? 'block'
                                  : 'none',
                            }}
                          >
                            {fieldError('scheduleDateFrom') ||
                              fieldError('scheduleDateTo')}
                          </FormFeedback>
                        </FormGroup>
                      </Col>
                      <Col sm={6}>
                        <FormGroup>
                          <Label for="scheduleId">Employee Schedule</Label>
                          <Select
                            inputId="scheduleId"
                            placeholder="Select a schedule"
                            onChange={option => {
                              setSelectedSchedule(option)
                              formik.setFieldValue(
                                'scheduleId',
                                option.value.id
                              )
                            }}
                            value={selectedSchedule}
                            options={schedules}
                            styles={selectStyles(!!fieldError('scheduleId'))}
                            isLoading={loadingSchedules}
                            isDisabled={loadingSchedules}
                          />
                          {selectedSchedule ? (
                            <FormText>
                              {formatTime(selectedSchedule.value.timeIn)} -{' '}
                              {formatTime(selectedSchedule.value.timeOut)}
                              {selectedSchedule.value.shift
                                ? ` · ${selectedSchedule.value.shift} shift`
                                : ''}
                            </FormText>
                          ) : null}
                          <FormFeedback
                            style={{
                              display: fieldError('scheduleId')
                                ? 'block'
                                : 'none',
                            }}
                          >
                            {fieldError('scheduleId')}
                          </FormFeedback>
                        </FormGroup>
                      </Col>
                    </Row>
                    <Row>
                      <Col sm={12}>
                        <FormGroup>
                          <Label for="restDays">Rest Days</Label>
                          <Select
                            inputId="restDays"
                            placeholder="Select rest days"
                            isMulti
                            options={listOfRestDays}
                            value={selectedRestDays}
                            onChange={handleSelectedRestDays}
                            styles={selectStyles(!!fieldError('restDays'))}
                          />
                          <FormFeedback
                            style={{
                              display: fieldError('restDays')
                                ? 'block'
                                : 'none',
                            }}
                          >
                            {fieldError('restDays')}
                          </FormFeedback>
                        </FormGroup>
                      </Col>
                    </Row>

                    <SectionTitle title="Employee Portal account" />
                    <Row>
                      <Col sm={12}>
                        <FormGroup>
                          <Label for="email">Email (portal login)</Label>
                          <Input
                            id="email"
                            name="email"
                            type="email"
                            value={formik.values.email}
                            onChange={e => {
                              setEmailEdited(true)
                              formik.handleChange(e)
                            }}
                            invalid={!!fieldError('email')}
                          />
                          <FormFeedback>{fieldError('email')}</FormFeedback>
                          <FormText>
                            Office email: first name + last name + name
                            extension @gscwd.com
                            {defaultEmailTaken
                              ? ' (already used - please change it)'
                              : ''}
                            . The PDS from the Job Portal is copied to the
                            Employee Portal; leave credits are added like for a
                            Casual employee.
                          </FormText>
                        </FormGroup>
                      </Col>
                    </Row>
                  </>
                )}
              </>
            ) : null}
          </Form>
        </ModalBody>

        <ModalFooter>
          <Button
            type="submit"
            form="permanentRegistrationForm"
            color="info"
            disabled={submitting || !applicant}
          >
            Register
          </Button>
        </ModalFooter>
      </Modal>
    </>
  )
}

PermanentPortalRegistrationModal.propTypes = {
  showAddPerm: PropTypes.bool,
  handleCloseAddPerm: PropTypes.func,
}

export default PermanentPortalRegistrationModal
