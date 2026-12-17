import React from 'react'
import PropTypes from 'prop-types'

/** Modal title for anything opened from a publication: what the modal does + which publication */
const PublicationModalTitle = ({ title, data = {} }) => (
  <div>
    <h5 className="modal-title mb-0">{title}</h5>
    {data.positionTitle ? (
      <p className="text-muted font-size-13 fw-normal mb-0 mt-1">
        {data.positionTitle}
        {data.itemNumber ? ` · ${data.itemNumber}` : ''}
        {data.assignment ? ` · ${data.assignment}` : ''}
      </p>
    ) : null}
  </div>
)

PublicationModalTitle.propTypes = {
  title: PropTypes.string,
  data: PropTypes.object,
}

export default PublicationModalTitle
