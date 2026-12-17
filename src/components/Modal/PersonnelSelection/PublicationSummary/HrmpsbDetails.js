import React, { useState, useEffect } from 'react'
import { isEmpty } from 'lodash'
import { useDispatch, useSelector } from 'react-redux'
import PropTypes from 'prop-types'

import {
  Button,
  Table,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Alert,
} from 'reactstrap'
import { removePsbMember } from 'helpers/backend_helper'
import { fetchPsbDetails } from 'store/actions'
import ToastrNotification from 'components/Notifications/ToastrNotification'
import LoadingIndicator from 'components/LoaderSpinner/LoadingIndicator'
import SwapPsbMember from './SwapPsbMember'
import { publicationStatus } from 'constants/publicationStatus'

const HrmpsbDetails = props => {
  const { modalData } = props
  // redux state for list of applicants
  const { psbDetails, loadingPsbDetails, psbSummary } = useSelector(state => ({
    psbDetails: state.personnelSelectionBoard.response.psbDetails,
    loadingPsbDetails: state.personnelSelectionBoard.loading.loadingPsbDetails,
    psbSummary: state.personnelSelectionBoard.response.psbSummary,
  }))

  // Modal for Confirmation before proceeding
  const [memberRole, setMemberRole] = useState('')
  const [showSwapPsbMember, setShowSwapPsbMember] = useState(false)

  const dispatch = useDispatch()

  // Remove PSB member (PSB 2 and below), with confirmation
  const [memberToRemove, setMemberToRemove] = useState(null)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState('')
  const [removedMessage, setRemovedMessage] = useState('')
  const psbNoOf = role => Number(String(role || '').replace(/\D/g, ''))

  const confirmRemove = async () => {
    if (!memberToRemove) return
    setRemoving(true)
    setRemoveError('')
    try {
      await removePsbMember(modalData.vppId, psbNoOf(memberToRemove.role))
      setRemovedMessage(
        `${memberToRemove.fullName} was removed from the HRMPSB.`
      )
      setMemberToRemove(null)
      dispatch(fetchPsbDetails(modalData.vppId))
    } catch (e) {
      setRemoveError(
        e?.response?.data?.message || 'Could not remove the PSB member.'
      )
    } finally {
      setRemoving(false)
    }
  }

  const handleCloseSwapPsbMember = () => setShowSwapPsbMember(false)
  const handleShowSwapPsbMember = role => {
    setMemberRole(role)
    setShowSwapPsbMember(true)
  }

  return (
    <>
      {loadingPsbDetails ? (
        <LoadingIndicator />
      ) : (
        <div className="table-responsive">
          <Table className="table mb-0">
            <tbody>
              {!isEmpty(psbDetails) ? (
                <>
                  {/* Plantilla Item No. */}
                  {/* {!isEmpty(modalData.itemNumber) ? (
                    <tr>
                      <td>Plantilla Item No./s</td>
                      <td>{modalData.itemNumber}</td>
                    </tr>
                  ) : null} */}

                  {/* Exam Row */}
                  {psbDetails.schedule.exam ? (
                    <>
                      <tr>
                        <td>Exam Schedule</td>
                        <td>{psbDetails.schedule.exam.schedule}</td>
                      </tr>

                      <tr>
                        <td>Exam Venue</td>
                        <td>{psbDetails.schedule.exam.venue}</td>
                      </tr>
                    </>
                  ) : null}

                  {/* Interview Row */}
                  {psbDetails.schedule.interview ? (
                    <>
                      <tr>
                        <td>Interview Schedule</td>
                        <td>{psbDetails.schedule.interview.schedule}</td>
                      </tr>
                      <tr>
                        <td>Interview Venue</td>
                        <td>{psbDetails.schedule.interview.venue}</td>
                      </tr>
                    </>
                  ) : null}

                  {/* No. of Applicants Row */}
                  <tr>
                    <td>No. of Applicants</td>
                    <td>{psbDetails.noOfApplicants || '--'}</td>
                  </tr>

                  <tr>
                    <td>No. of Qualified Applicants</td>
                    <td>{psbSummary.numberOfQualifiedApplicants || '--'}</td>
                  </tr>

                  <tr>
                    <td>No. of Interviewed Applicants</td>
                    <td>{psbSummary.numberOfInterviewedApplicants || '--'}</td>
                  </tr>

                  {/* PSB Members Row */}
                  <tr>
                    <td>PSB Members</td>
                    <td>
                      <Table className="table mb-0">
                        <tbody>
                          {!isEmpty(psbDetails.psbMembers) ? (
                            psbDetails.psbMembers.map((member, i) => {
                              return (
                                <tr key={i}>
                                  <td>{member.role}</td>
                                  <td>{member.fullName}</td>
                                  <td>{member.psbMemberStatus}</td>

                                  {/* Hide swap button if this status is present */}
                                  {modalData.postingStatus ===
                                    publicationStatus.INTERVIEWDONE ||
                                  modalData.postingStatus ===
                                    publicationStatus.APPAUTHSELECTION ||
                                  modalData.postingStatus ===
                                    publicationStatus.APPAUTHSELECTIONDONE ||
                                  modalData.postingStatus ===
                                    publicationStatus.SETDOE ||
                                  modalData.postingStatus ===
                                    publicationStatus.HIRINGDONE ||
                                  modalData.postingStatus ===
                                    publicationStatus.DOESET ||
                                  member.psbMemberStatus ===
                                    'Declined' ? null : (
                                    <td className="text-nowrap">
                                      <Button
                                        type="button"
                                        color="info"
                                        title="Swap PSB member"
                                        onClick={() =>
                                          handleShowSwapPsbMember(member.role)
                                        }
                                      >
                                        <i className="bx bx-transfer-alt"></i>
                                      </Button>
                                      {/* PSB 1 (chairman) cannot be removed */}
                                      {psbNoOf(member.role) >= 2 ? (
                                        <Button
                                          type="button"
                                          color="danger"
                                          className="ms-2"
                                          title="Remove PSB member"
                                          onClick={() => {
                                            setRemoveError('')
                                            setMemberToRemove(member)
                                          }}
                                        >
                                          <i className="bx bx-trash"></i>
                                        </Button>
                                      ) : null}
                                    </td>
                                  )}
                                </tr>
                              )
                            })
                          ) : (
                            <tr>
                              <td colSpan={3}>No Members Set</td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </td>
                  </tr>
                </>
              ) : (
                <tr>
                  <td colSpan={2} className="text-center text-danger">
                    No Records Found
                  </td>
                </tr>
              )}
            </tbody>
          </Table>

          {removedMessage ? (
            <ToastrNotification
              toastType={'success'}
              notifMessage={removedMessage}
            />
          ) : null}

          {/* Remove PSB member confirmation */}
          <Modal
            isOpen={!!memberToRemove}
            toggle={() => !removing && setMemberToRemove(null)}
            centered
          >
            <ModalHeader toggle={() => !removing && setMemberToRemove(null)}>
              Remove PSB Member
            </ModalHeader>
            <ModalBody>
              {removeError ? <Alert color="danger">{removeError}</Alert> : null}
              <p className="mb-2">
                Remove <strong>{memberToRemove?.fullName}</strong> (
                {memberToRemove?.role}) from the HRMPSB of this publication?
              </p>
              <p className="text-muted mb-0">
                The member will no longer see or rate this interview, and the
                rating will proceed with the remaining PSB members. This cannot
                be undone.
              </p>
            </ModalBody>
            <ModalFooter>
              <Button
                color="secondary"
                disabled={removing}
                onClick={() => setMemberToRemove(null)}
              >
                Cancel
              </Button>
              <Button
                color="danger"
                disabled={removing}
                onClick={confirmRemove}
              >
                {removing ? 'Removing...' : 'Remove'}
              </Button>
            </ModalFooter>
          </Modal>

          <SwapPsbMember
            showSwapPsbMember={showSwapPsbMember}
            vppId={modalData.vppId}
            memberRole={memberRole}
            handleCloseSwapPsbMember={handleCloseSwapPsbMember}
          />
        </div>
      )}
    </>
  )
}

HrmpsbDetails.propTypes = {
  modalData: PropTypes.object,
}

export default HrmpsbDetails
