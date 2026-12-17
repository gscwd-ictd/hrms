import { publicationStatus as S } from 'constants/publicationStatus'

/**
 * Personnel Selection pipeline: the 16 publication statuses grouped into 5 stages,
 * who must act next, and HR's next action (key of a handler in PublicationPositions).
 */
export const PIPELINE_STAGES = [
  {
    n: 1,
    icon: 'bx-news',
    name: 'Publication',
    steps: 'CSC approval · Open · Closed',
  },
  {
    n: 2,
    icon: 'bx-list-check',
    name: 'Shortlisting',
    steps: 'Endorse to manager · Manager picks',
  },
  {
    n: 3,
    icon: 'bx-edit',
    name: 'Assessment',
    steps: 'Exam · Interview · PSB rating',
  },
  {
    n: 4,
    icon: 'bx-user-check',
    name: 'GM selection',
    steps: 'Send to GM · GM picks',
  },
  {
    n: 5,
    icon: 'bx-calendar-check',
    name: 'Appointment',
    steps: 'Set effectivity · or close',
  },
]

export const OWNERS = {
  HR: { label: 'HR', color: 'primary' },
  MANAGER: { label: 'Requesting manager', color: 'warning' },
  PSB: { label: 'PSB', color: 'info' },
  GM: { label: 'GM', color: 'success' },
  DONE: { label: 'Done', color: 'secondary' },
}

/** row: a publication from prf/approved/v2 with postingStatus already passed through displayPostingStatus */
export const pipelineOf = row => {
  const withExam = Number(row.withExam) === 1
  switch (row.postingStatus) {
    case S.FORCSCAPPROVAL:
      return {
        stage: 1,
        owner: 'HR',
        step: 'Waiting for CSC posting',
        next: 'Set deadline',
        action: 'deadline',
      }
    case S.OPENFORAPP:
      return {
        stage: 1,
        owner: 'HR',
        step: 'Open for application',
        next: 'Close applications',
        action: 'closeApplication',
      }
    case S.CLOSEDFORAPP:
      return {
        stage: 2,
        owner: 'HR',
        step: 'Applications closed',
        next: 'Endorse to manager',
        action: 'sendEndorsement',
      }
    case S.REQENTITYSELECT:
      return {
        stage: 2,
        owner: 'MANAGER',
        step: 'Endorsed to manager',
        next: 'Manager shortlists',
      }
    case S.REQENTITYSELECTDONE:
      return withExam
        ? {
            stage: 2,
            owner: 'HR',
            step: 'Manager shortlisted',
            next: 'Schedule exam',
            action: 'scheduleExamination',
          }
        : {
            stage: 2,
            owner: 'HR',
            step: 'Manager shortlisted',
            next: 'Schedule interview',
            action: 'scheduleInterview',
          }
    case S.SCHEDFOREXAM:
      return {
        stage: 3,
        owner: 'HR',
        step: 'Scheduled for examination',
        next: 'Enter exam scores',
        action: 'examScore',
      }
    case S.EXAMDONE:
      return {
        stage: 3,
        owner: 'HR',
        step: 'Examination done',
        next: 'Schedule interview',
        action: 'scheduleInterview',
      }
    case S.SCHEDFORINTERVIEW:
    case 'Interview ongoing':
      return {
        stage: 3,
        owner: 'PSB',
        step: row.postingStatus,
        next: 'PSB rates applicants',
      }
    case S.INTERVIEWDONE:
      return {
        stage: 3,
        owner: 'HR',
        step: 'Interview done',
        next: 'Send summary to GM',
        action: 'sendPsbSummary',
      }
    case S.APPAUTHSELECTION:
      return {
        stage: 4,
        owner: 'GM',
        step: 'With the GM for selection',
        next: 'GM picks applicant/s',
      }
    case S.APPAUTHSELECTIONDONE:
      return {
        stage: 5,
        owner: 'HR',
        step: 'GM picked nobody',
        next: 'Close publication',
        action: 'viewSelectedByAppAuth',
      }
    case S.SETDOE:
      return {
        stage: 5,
        owner: 'HR',
        step: `GM picked ${row.numberOfSelectedApplicants} applicant${
          Number(row.numberOfSelectedApplicants) === 1 ? '' : 's'
        }`,
        next: 'Set effectivity',
        action: 'setAppointmentEffectivity',
      }
    case S.HIRINGDONE:
      return {
        stage: 6,
        owner: 'DONE',
        step: 'Hiring process done',
        next: 'View in Results of Hiring',
      }
    default:
      return { stage: 1, owner: 'HR', step: row.postingStatus || '—', next: '' }
  }
}
