import React, { useEffect, useState } from 'react'
import { isEmpty } from 'lodash'
import PropTypes from 'prop-types'
import { noticeTypes } from 'constants/selectInputs'
import { useDispatch, useSelector } from 'react-redux'
import {
  resetServiceRecordErrorLog,
  fetchPlantilla,
  fetchServiceRecords,
} from 'store/actions'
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
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Spinner,
} from 'reactstrap'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import * as Yup from 'yup'
import { useFormik } from 'formik'
import { useParams } from 'react-router-dom'
import ConfirmationSubmitServiceRecord from 'components/Modal/Confirmation/ConfirmationSubmitServiceRecord'
import { getCurrentSalaryGradeOfEmployee } from 'helpers/backend_helper'
import Select from 'react-select'

// import scss
import 'styles/custom_gscwd/pages/employeeassignment.scss'

// salary grades 1-33; step increments 1-8, except SG 33 which has steps 1-2 only
const SALARY_GRADES = Array.from({ length: 33 }, (_, i) => i + 1)
const maxStepOf = salaryGrade => (Number(salaryGrade) === 33 ? 2 : 8)
const stepsOf = salaryGrade =>
  Array.from({ length: maxStepOf(salaryGrade) }, (_, i) => i + 1)

const AddServiceRecordModal = props => {
  const { isOpen, toggle } = props
  const { employeeId } = useParams()
  const dispatch = useDispatch()

  const {
    responseSubmitNSR,
    loadingSubmit,
    errorSubmit,
    plantilla,
    loadingPlantilla,
  } = useSelector(state => ({
    responseSubmitNSR: state.serviceRecord.response.submitNewServiceRecord,
    loadingSubmit: state.serviceRecord.response.isLoading,
    errorSubmit: state.serviceRecord.response.error,

    plantilla: state.plantilla.list,
    loadingPlantilla: state.plantilla.isLoading,
  }))

  // current salary grade of the employee (defaults of the actual salary grade fields)
  const [currentSg, setCurrentSg] = useState(null)
  const thisYear = new Date().getFullYear()

  // formik initialization
  const formik = useFormik({
    enableReinitialize: true,

    initialValues: {
      effectivityDate: '',
      status: '',
      employeeId: employeeId || '',
      positionId: currentSg?.positionId || '',
      actualSalaryGrade: currentSg?.salaryGrade || 1,
      actualStepIncrement: currentSg?.stepIncrement || 1,
      actualSgYear: currentSg?.sgYear || '',
      adjustedSalaryGrade: 1,
      adjustedStepIncrement: 1,
      adjustedSgYear: thisYear,
    },
    validationSchema: Yup.object().shape({
      effectivityDate: Yup.string().required('Select Effectivity Data'),
      status: Yup.string().required('Select Type of Notice'),
      employeeId: Yup.string().required(),
      positionId: Yup.string().required('Select a Position Title'),
      actualSalaryGrade: Yup.number().required('Input Salary Grade'),
      actualStepIncrement: Yup.number().required('Input Step Increment'),
      actualSgYear: Yup.string().required(
        'Input Salary Grade Table Effectivity Year'
      ),
      adjustedSalaryGrade: Yup.number().required('Input Salary Grade'),
      adjustedStepIncrement: Yup.number().required('Input Step Increment'),
      adjustedSgYear: Yup.string().required(
        'Input Salary Grade Table Effectivity Year'
      ),
    }),
    onSubmit: values => {
      toggleConfirmationModal()
    },
  })

  /**
   * Modal
   */
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const toggleConfirmationModal = () =>
    setShowConfirmationModal(!showConfirmationModal)

  // Reset response state upon close of modal
  useEffect(() => {
    if (!isOpen) {
      formik.resetForm()
      dispatch(resetServiceRecordErrorLog())
    } else {
      dispatch(fetchPlantilla())
      getCurrentSalaryGradeOfEmployee(employeeId)
        .then(res => setCurrentSg(res && res.salaryGrade ? res : null))
        .catch(() => setCurrentSg(null))
    }
  }, [isOpen])

  // SG 33 has steps 1-2 only: keep the step within range when the salary grade changes
  useEffect(() => {
    ;['actual', 'adjusted'].forEach(kind => {
      const sg = formik.values[`${kind}SalaryGrade`]
      const step = Number(formik.values[`${kind}StepIncrement`])
      if (step > maxStepOf(sg))
        formik.setFieldValue(`${kind}StepIncrement`, maxStepOf(sg))
    })
  }, [formik.values.actualSalaryGrade, formik.values.adjustedSalaryGrade])

  // Execute after successful submission of form
  useEffect(() => {
    if (!isEmpty(responseSubmitNSR)) {
      formik.resetForm()

      toggle()

      // fetch new service record list
      dispatch(fetchServiceRecords(employeeId))
    }
  }, [responseSubmitNSR])

  return (
    <>
      <Modal isOpen={isOpen} toggle={toggle} size="xl" centered>
        <ModalHeader toggle={toggle}>Service Record</ModalHeader>

        {/* Info Alert with Spinner */}
        {loadingSubmit ? (
          <Alert
            color="info"
            className="alert-dismissible fade show"
            role="alert"
          >
            <i className="mdi mdi-loadingSubmit mdi-spin me-2"></i> Sending
            Request
          </Alert>
        ) : null}

        {/* Error Alert */}
        {errorSubmit ? (
          <ToastrNotification
            toastType={'errorSubmit'}
            notifMessage={errorSubmit}
          />
        ) : null}

        {/* Success Alert */}
        {!isEmpty(responseSubmitNSR) ? (
          <ToastrNotification
            toastType={'success'}
            notifMessage={'Service Record is now added'}
          />
        ) : null}

        <ConfirmationSubmitServiceRecord
          isOpen={showConfirmationModal}
          toggle={toggleConfirmationModal}
          formData={formik.values}
        />

        <ModalBody>
          {/* <ComingSoon /> */}
          <Form
            id="empInfoForm"
            onSubmit={e => {
              e.preventDefault()
              formik.handleSubmit()
              return false
            }}
          >
            <div className="outer">
              <Row>
                {/* last working day date field */}
                <Col sm={3}>
                  <FormGroup>
                    <Label for="effectivityDate">Effectivity Date</Label>
                    <Input
                      name="effectivityDate"
                      type="date"
                      className="form-control"
                      id="effectivityDate-Input"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.effectivityDate || ''}
                      invalid={
                        formik.touched.effectivityDate &&
                        formik.errors.effectivityDate
                          ? true
                          : false
                      }
                    />
                    {formik.touched.effectivityDate &&
                    formik.errors.effectivityDate ? (
                      <FormFeedback type="invalid">
                        {formik.errors.effectivityDate}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                {/* notice type select field */}
                <Col sm={3}>
                  <FormGroup>
                    <Label for="status">Notice Type</Label>
                    <Input
                      name="status"
                      type="select"
                      className="form-control"
                      id="status-select"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.status || ''}
                      invalid={
                        formik.touched.status && formik.errors.status
                          ? true
                          : false
                      }
                    >
                      <option value="">Choose...</option>
                      {noticeTypes.map((nt, idx) => (
                        <option key={idx} value={nt.value}>
                          {nt.label}
                        </option>
                      ))}
                    </Input>
                    {formik.touched.status && formik.errors.status ? (
                      <FormFeedback type="invalid">
                        {formik.errors.status}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                {/* plantilla select field */}
                <Col sm={6}>
                  <FormGroup>
                    <Label for="positionId">Item Code | Position Name</Label>
                    <Select
                      name="positionId"
                      id="positionId-select"
                      placeholder="Search item code or position..."
                      isClearable
                      isSearchable
                      isLoading={loadingPlantilla}
                      isDisabled={loadingPlantilla}
                      options={plantilla.map(position => ({
                        value: position.positionId,
                        label:
                          position.itemNumber + ' | ' + position.positionTitle,
                      }))}
                      value={
                        plantilla
                          .filter(
                            p => p.positionId === formik.values.positionId
                          )
                          .map(p => ({
                            value: p.positionId,
                            label: p.itemNumber + ' | ' + p.positionTitle,
                          }))[0] || null
                      }
                      onChange={option =>
                        formik.setFieldValue(
                          'positionId',
                          option ? option.value : ''
                        )
                      }
                      onBlur={() => formik.setFieldTouched('positionId', true)}
                      menuPortalTarget={document.body}
                      styles={{
                        menuPortal: base => ({ ...base, zIndex: 9999 }),
                      }}
                    />
                    {formik.touched.positionId && formik.errors.positionId ? (
                      <FormFeedback type="invalid" className="d-block">
                        {formik.errors.positionId}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                {/* Actual salary grade and increment. Input fields */}
                <Col sm={4}>
                  <FormGroup>
                    <Label for="actualSgYear">Actual Salary Grade Year</Label>
                    <Input
                      name="actualSgYear"
                      type="number"
                      min="1900"
                      max="2099"
                      step="1"
                      placeholder="YYYY"
                      className="form-control"
                      id="actualSgYear-Input"
                      disabled={!!currentSg?.sgYear}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.actualSgYear || ''}
                      invalid={
                        formik.touched.actualSgYear &&
                        formik.errors.actualSgYear
                          ? true
                          : false
                      }
                    />
                    {formik.touched.actualSgYear &&
                    formik.errors.actualSgYear ? (
                      <FormFeedback type="invalid">
                        {formik.errors.actualSgYear}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                <Col sm={4}>
                  <FormGroup>
                    <Label for="actualSalaryGrade">Actual Salary Grade</Label>
                    <Input
                      name="actualSalaryGrade"
                      type="select"
                      className="form-control"
                      id="actualSalaryGrade-Input"
                      disabled={!!currentSg?.sgYear}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.actualSalaryGrade || ''}
                      invalid={
                        formik.touched.actualSalaryGrade &&
                        formik.errors.actualSalaryGrade
                          ? true
                          : false
                      }
                    >
                      {SALARY_GRADES.map(sg => (
                        <option key={sg} value={sg}>
                          {sg}
                        </option>
                      ))}
                    </Input>
                    {formik.touched.actualSalaryGrade &&
                    formik.errors.actualSalaryGrade ? (
                      <FormFeedback type="invalid">
                        {formik.errors.actualSalaryGrade}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                <Col sm={4}>
                  <FormGroup>
                    <Label for="actualStepIncrement">
                      Actual Step Increment
                    </Label>
                    <Input
                      name="actualStepIncrement"
                      type="select"
                      className="form-control"
                      id="actualStepIncrement-Input"
                      disabled={!!currentSg?.sgYear}
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.actualStepIncrement || ''}
                      invalid={
                        formik.touched.actualStepIncrement &&
                        formik.errors.actualStepIncrement
                          ? true
                          : false
                      }
                    >
                      {stepsOf(formik.values.actualSalaryGrade).map(si => (
                        <option key={si} value={si}>
                          {si}
                        </option>
                      ))}
                    </Input>
                    {formik.touched.actualStepIncrement &&
                    formik.errors.actualStepIncrement ? (
                      <FormFeedback type="invalid">
                        {formik.errors.actualStepIncrement}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                {/* Adjusted salary grade and increment. Input fields */}
                <Col sm={4}>
                  <FormGroup>
                    <Label for="adjustedSgYear">
                      Adjusted Salary Grade Year
                    </Label>
                    <Input
                      name="adjustedSgYear"
                      type="number"
                      min="1900"
                      max="2099"
                      step="1"
                      placeholder="YYYY"
                      className="form-control"
                      id="adjustedSgYear-Input"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.adjustedSgYear || ''}
                      invalid={
                        formik.touched.adjustedSgYear &&
                        formik.errors.adjustedSgYear
                          ? true
                          : false
                      }
                    />
                    {formik.touched.adjustedSgYear &&
                    formik.errors.adjustedSgYear ? (
                      <FormFeedback type="invalid">
                        {formik.errors.adjustedSgYear}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                <Col sm={4}>
                  <FormGroup>
                    <Label for="adjustedSalaryGrade">
                      Adjusted Salary Grade
                    </Label>
                    <Input
                      name="adjustedSalaryGrade"
                      type="select"
                      className="form-control"
                      id="adjustedSalaryGrade-Input"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.adjustedSalaryGrade || ''}
                      invalid={
                        formik.touched.adjustedSalaryGrade &&
                        formik.errors.adjustedSalaryGrade
                          ? true
                          : false
                      }
                    >
                      {SALARY_GRADES.map(sg => (
                        <option key={sg} value={sg}>
                          {sg}
                        </option>
                      ))}
                    </Input>
                    {formik.touched.adjustedSalaryGrade &&
                    formik.errors.adjustedSalaryGrade ? (
                      <FormFeedback type="invalid">
                        {formik.errors.adjustedSalaryGrade}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>

                <Col sm={4}>
                  <FormGroup>
                    <Label for="adjustedStepIncrement">
                      Adjusted Step Increment
                    </Label>
                    <Input
                      name="adjustedStepIncrement"
                      type="select"
                      className="form-control"
                      id="adjustedStepIncrement-Input"
                      onChange={formik.handleChange}
                      onBlur={formik.handleBlur}
                      value={formik.values.adjustedStepIncrement || ''}
                      invalid={
                        formik.touched.adjustedStepIncrement &&
                        formik.errors.adjustedStepIncrement
                          ? true
                          : false
                      }
                    >
                      {stepsOf(formik.values.adjustedSalaryGrade).map(si => (
                        <option key={si} value={si}>
                          {si}
                        </option>
                      ))}
                    </Input>
                    {formik.touched.adjustedStepIncrement &&
                    formik.errors.adjustedStepIncrement ? (
                      <FormFeedback type="invalid">
                        {formik.errors.adjustedStepIncrement}
                      </FormFeedback>
                    ) : null}
                  </FormGroup>
                </Col>
              </Row>
            </div>
          </Form>
        </ModalBody>

        <ModalFooter>
          <Button type="submit" form="empInfoForm" color="info">
            Submit
          </Button>
        </ModalFooter>
      </Modal>
    </>
  )
}

AddServiceRecordModal.propTypes = {
  isOpen: PropTypes.bool,
  toggle: PropTypes.func,
}

export default AddServiceRecordModal
