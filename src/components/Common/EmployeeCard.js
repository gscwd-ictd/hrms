import React from 'react'
import PropTypes from 'prop-types'
import EmployeeIcon from './EmployeeIcon'
import { Alert, Button, Spinner } from 'reactstrap'
import { SnakeToCapital } from 'functions/SnakeToCapital'
import { DashRemoval } from 'functions/DashRemoval'

const EmployeeCard = props => {
  const {
    width,
    height,
    name,
    companyId,
    photoUrl,
    positionTitle,
    natureOfAppointment,
    // optional (employee details page): photo / signature upload
    onUploadPhoto,
    uploadingPhoto,
    showSignature,
    signatureUrl,
    onUploadSignature,
    uploadingSignature,
  } = props

  const IMAGE_TYPES = 'image/jpeg,image/png'
  const pickFile = handler => event => {
    const file = event.target.files && event.target.files[0]
    event.target.value = '' // the same file can be picked again
    if (file && handler) handler(file)
  }

  return (
    <>
      {companyId && name ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            gap: '1rem',
            backgroundColor: 'white',
            padding: '1rem',
          }}
        >
          <div style={{ height: '100%' }}>
            {onUploadPhoto ? (
              <label
                htmlFor="employeePhotoUpload"
                title="Click to upload a new photo (JPG / PNG, saved as 600 x 600 JPG)"
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  cursor: uploadingPhoto ? 'wait' : 'pointer',
                  marginBottom: 0,
                }}
              >
                <EmployeeIcon
                  avatarUrl={photoUrl}
                  name={name}
                  width={width}
                  height={height}
                />
                <span
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    backgroundColor: '#556ee6',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: '0 0 0 3px white',
                  }}
                >
                  {uploadingPhoto ? (
                    <Spinner size="sm" />
                  ) : (
                    <i className="bx bxs-camera"></i>
                  )}
                </span>
                <input
                  id="employeePhotoUpload"
                  type="file"
                  accept={IMAGE_TYPES}
                  style={{ display: 'none' }}
                  disabled={uploadingPhoto}
                  onChange={pickFile(onUploadPhoto)}
                />
              </label>
            ) : (
              <EmployeeIcon
                avatarUrl={photoUrl}
                name={name}
                width={width}
                height={height}
              />
            )}
          </div>
          <div>
            <p
              style={{
                fontWeight: 'bold',
                fontSize: '1.25rem',
                marginBottom: 0,
              }}
            >
              {name || ''}
            </p>
            <p
              style={{
                fontSize: '1rem',
                marginBottom: 0,
              }}
              className="fw-semibold"
            >
              {companyId || ''}
            </p>
            <p
              style={{
                fontSize: '1rem',
                marginBottom: 0,
              }}
            >
              {positionTitle || ''}
            </p>
            <p
              style={{
                fontSize: '1rem',
                marginBottom: 0,
              }}
              className="text-capitalize"
            >
              {DashRemoval(natureOfAppointment) || ''}
            </p>
          </div>

          {showSignature ? (
            <div
              style={{
                marginLeft: 'auto',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  width: 220,
                  height: 90,
                  border: '1px dashed #ced4da',
                  borderRadius: 6,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                  backgroundColor: '#fafafa',
                }}
              >
                {signatureUrl ? (
                  <img
                    src={`${process.env.REACT_APP_IMAGE_SERVER_URL}${signatureUrl}`}
                    alt="Signature"
                    style={{ maxWidth: '100%', maxHeight: '100%' }}
                  />
                ) : (
                  <span className="text-muted small">No signature</span>
                )}
              </div>
              {onUploadSignature ? (
                <>
                  <Button
                    tag="label"
                    htmlFor="employeeSignatureUpload"
                    color="info"
                    size="sm"
                    className="mb-0"
                    disabled={uploadingSignature}
                    style={{ cursor: uploadingSignature ? 'wait' : 'pointer' }}
                  >
                    {uploadingSignature ? (
                      <Spinner size="sm" className="me-1" />
                    ) : (
                      <i className="bx bx-upload me-1"></i>
                    )}
                    Upload Signature
                  </Button>
                  <span className="text-muted" style={{ fontSize: '0.7rem' }}>
                    JPG / PNG, saved as 816 x 838 PNG
                  </span>
                  <input
                    id="employeeSignatureUpload"
                    type="file"
                    accept={IMAGE_TYPES}
                    style={{ display: 'none' }}
                    disabled={uploadingSignature}
                    onChange={pickFile(onUploadSignature)}
                  />
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <Alert
          color="warning"
          role="alert"
          style={{
            textAlign: 'center',
            textTransform: 'uppercase',
            fontSize: '1rem',
          }}
        >
          UNFILLED POSITION
        </Alert>
      )}
    </>
  )
}

EmployeeCard.defaultProps = {
  name: '',
  companyId: '',
  photoUrl: '',
  positionTitle: '',
  natureOfAppointment: '',
  onUploadPhoto: null,
  uploadingPhoto: false,
  showSignature: false,
  signatureUrl: '',
  onUploadSignature: null,
  uploadingSignature: false,
}

EmployeeCard.propTypes = {
  name: PropTypes.string,
  height: PropTypes.number,
  width: PropTypes.number,
  companyId: PropTypes.string,
  photoUrl: PropTypes.string,
  positionTitle: PropTypes.string,
  natureOfAppointment: PropTypes.string,
  onUploadPhoto: PropTypes.func,
  uploadingPhoto: PropTypes.bool,
  showSignature: PropTypes.bool,
  signatureUrl: PropTypes.string,
  onUploadSignature: PropTypes.func,
  uploadingSignature: PropTypes.bool,
}

export default EmployeeCard
