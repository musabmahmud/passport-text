import React, { useState, useEffect } from 'react'
import { toast } from 'sonner'

const App = () => {
  const [mrzText, setMrzText] = useState('')
  const [passportData, setPassportData] = useState(null)
  const [passportValidity, setPassportValidity] = useState(10) // Default 5 years
  const [formData, setFormData] = useState({
    surname: '',
    givenName: '',
    personalNo: '',
    dateOfBirth: '',
    sex: '',
    placeOfBirth: '',
    dateOfIssue: '',
    dateOfExpiry: ''
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitStatus, setSubmitStatus] = useState(null)

  // Parse MRZ data
  const parseMRZ = text => {
    const lines = text.split('\n').filter(line => line.trim() !== '')
    if (lines.length < 2) return null

    const line1 = lines[0].trim()
    const line2 = lines[1].trim()

    // Extract document type and country
    const documentType = line1.substring(0, 1)
    const issuingCountry = line1.substring(1, 4)

    // Extract name components
    const namePart = line1.substring(5)
    const nameParts = namePart.split('<<')
    const surname = nameParts[0].replace(/</g, ' ').trim()
    const givenName =
      nameParts.length > 1 ? nameParts[1].replace(/</g, ' ').trim() : ''

    // Extract passport details
    const passportNumber = line2.substring(0, 9)
    const nationality = line2.substring(10, 13)
    const dateOfBirth = line2.substring(13, 19)
    const sex = line2.substring(20, 21)
    const dateOfExpiry = line2.substring(21, 27)

    // Extract personal number from optional data
    const optionalData = line2.substring(28, 42)
    const personalNo = optionalData.replace(/</g, '').substring(0, 10)

    return {
      documentType,
      issuingCountry,
      surname,
      givenName,
      passportNumber,
      nationality,
      dateOfBirth,
      sex,
      dateOfExpiry,
      personalNo,
      placeOfBirth: 'Dhaka', // Not available in MRZ
      dateOfIssue: '' // Not available in MRZ
    }
  }

  // Format MRZ date to DD-MM-YYYY
  const formatMRZDate = mrzDate => {
    if (typeof mrzDate !== 'string' || mrzDate.length < 6) {
      return 'Invalid date format'
    }

    const cleanDate = mrzDate.replace(/\D/g, '')
    if (cleanDate.length !== 6) {
      return 'Invalid date format'
    }

    const year = parseInt(cleanDate.substring(0, 2), 10)
    const month = cleanDate.substring(2, 4)
    const day = cleanDate.substring(4, 6)

    // Determine century - use a threshold of 50
    const fullYear = year >= 50 ? 1900 + year : 2000 + year

    return `${day}-${month}-${fullYear}`
  }

  // Calculate date of issue from expiry date and validity period
  const calculateIssueDate = (expiryDate, validityYears) => {
    if (!expiryDate || expiryDate.includes('Invalid')) {
      return 'Invalid expiry date'
    }

    // Parse expiry date (DD-MM-YYYY format)
    const [day, month, year] = expiryDate.split('-').map(Number)

    // Create Date object
    const expiryDateObj = new Date(year, month - 1, day)

    // Subtract validity years
    const issueDateObj = new Date(expiryDateObj)
    issueDateObj.setFullYear(issueDateObj.getFullYear() - validityYears)

    // Add 1 day
    issueDateObj.setDate(issueDateObj.getDate() + 1)

    // Format back to DD-MM-YYYY
    const issueDay = String(issueDateObj.getDate()).padStart(2, '0')
    const issueMonth = String(issueDateObj.getMonth() + 1).padStart(2, '0')
    const issueYear = issueDateObj.getFullYear()

    return `${issueDay}-${issueMonth}-${issueYear}`
  }

  const handleChangeInput = e => {
    const text = e.target.value
    setMrzText(text)

    if (text.includes('\n')) {
      const parsedData = parseMRZ(text)
      if (parsedData) {
        setPassportData(parsedData)
        const formattedExpiry = formatMRZDate(parsedData.dateOfExpiry)
        const formattedBirth = formatMRZDate(parsedData.dateOfBirth)

        setFormData({
          passportNumber: parsedData.passportNumber,
          surname: parsedData.surname,
          givenName: parsedData.givenName,
          personalNo: parsedData.personalNo,
          dateOfBirth: formattedBirth,
          sex: parsedData.sex === 'M' ? 'male' : 'female',
          placeOfBirth: '',
          dateOfIssue: calculateIssueDate(formattedExpiry, passportValidity),
          dateOfExpiry: formattedExpiry
        })
      }
    }
  }

  const handleInputChange = e => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleValidityChange = e => {
    const validity = parseInt(e.target.value)
    setPassportValidity(validity)

    // Recalculate issue date when validity changes
    if (formData.dateOfExpiry && !formData.dateOfExpiry.includes('Invalid')) {
      const newIssueDate = calculateIssueDate(formData.dateOfExpiry, validity)
      setFormData(prev => ({ ...prev, dateOfIssue: newIssueDate }))
    }
  }

  // Update issue date when expiry date changes
  useEffect(() => {
    if (formData.dateOfExpiry && !formData.dateOfExpiry.includes('Invalid')) {
      const newIssueDate = calculateIssueDate(
        formData.dateOfExpiry,
        passportValidity
      )
      setFormData(prev => ({ ...prev, dateOfIssue: newIssueDate }))
    }
  }, [formData.dateOfExpiry, passportValidity])

  // const handleSubmit = async e => {
  //   e.preventDefault()
  //   setIsSubmitting(true)

  //   try {
  //     // Create a hidden form and submit it
  //     const form = document.createElement('form')
  //     form.action =
  //       'https://docs.google.com/forms/d/e/1FAIpQLScREZYVXQrZN6mAGcEdDzHGH39o54wc7VuKa-XkZ2zbrHVIUw/formResponse'
  //     form.method = 'POST'
  //     form.target = '_blank'
  //     form.style.display = 'none'

  //     // Add form fields
  //     const addField = (name, value) => {
  //       const input = document.createElement('input')
  //       input.type = 'hidden'
  //       input.name = name
  //       input.value = value
  //       form.appendChild(input)
  //     }

  //     addField('entry.2005620554', formData.surname)
  //     addField('entry.1045781291', formData.givenName)
  //     addField('entry.1065046570', formData.personalNo)
  //     addField('entry.1166974658', formData.dateOfBirth)
  //     addField('entry.839337160', formData.sex)
  //     addField('entry.1850379648', formData.placeOfBirth)
  //     addField('entry.1476968374', formData.dateOfIssue)
  //     addField('entry.810078436', formData.dateOfExpiry)
  //     addField('entry.2063955071', passportValidity)

  //     document.body.appendChild(form)
  //     form.submit()
  //     document.body.removeChild(form)

  //     setSubmitStatus({
  //       success: true,
  //       message:
  //         'Form submitted successfully! Please check the new tab to complete the submission.'
  //     })
  //   } catch (error) {
  //     console.error(error)
  //     setSubmitStatus({
  //       success: false,
  //       message: 'Error submitting form. Please try again.'
  //     })
  //   } finally {
  //     setIsSubmitting(false)
  //   }
  // }
  const handleSubmit = async e => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Create URL with pre-filled form data
      const formUrl =
        'https://docs.google.com/forms/d/e/1FAIpQLScREZYVXQrZN6mAGcEdDzHGH39o54wc7VuKa-XkZ2zbrHVIUw/viewform'

      // Create URL parameters for pre-filling
      const params = new URLSearchParams()

      // Add all the form fields with their entry IDs
      params.append('entry.2005620554', formData.givenName || '') // First Name
      params.append('entry.1045781291', formData.surname || '') // Last Name
      params.append('entry.1065046570', 'Bangladesh') // Country
      params.append('entry.1166974658', formData.placeOfBirth || 'Dhaka') // City
      params.append('entry.839337160', '') // Country Traveling To (empty)
      params.append('entry.1850379648', formData.placeOfBirth || 'Dhaka') // Passport Issue Place
      params.append('entry.1476968374', formData.dateOfBirth || '') // Date of Birth
      params.append('entry.810078436', 'Bangladeshi') // Nationality
      params.append('entry.2063955071', formData.passportNumber || '') // Passport number
      params.append('entry.1234567890', formData.passportNumber || '') // Confirm Passport (same)
      params.append(
        'entry.0987654321',
        formData.sex ? formData.sex.toLowerCase() : ''
      ) // Gender
      params.append('entry.1122334455', formData.dateOfIssue || '') // Passport Issue Date
      params.append('entry.5544332211', formData.dateOfExpiry || '') // Passport Expiry Date
      params.append('entry.6677889900', '') // Visa Type (empty)
      params.append('entry.0099887766', '') // Marital status (empty)
      params.append('entry.1010101010', '') // Phone (empty)
      params.append('entry.2020202020', formData.personalNo || '') // National ID
      params.append('entry.3030303030', '') // Position applied for (empty)
      params.append('entry.4040404040', '') // Choice Medical Center Name (empty)
      params.append('entry.5050505050', '') // ReMark Agent Name (empty)

      // Open the form in a new tab with pre-filled data
      window.open(`${formUrl}?${params.toString()}`, '_blank')

      setSubmitStatus({
        success: true,
        message:
          'Google Form opened in a new tab with pre-filled data. Please review and submit the form.'
      })
    } catch (error) {
      console.error(error)
      setSubmitStatus({
        success: false,
        message: 'Error opening Google Form. Please try again.'
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className='app-container'>
      <div className='content'>
        <div className='input-section'>
          <div className='input-wrapper'>
            <label htmlFor='mrzInput'>
              <i className='fas fa-passport'></i> MRZ Text:
            </label>
            <textarea
              id='mrzInput'
              value={mrzText}
              onChange={handleChangeInput}
              placeholder='Paste the two lines of MRZ text here...'
            />
          </div>
        </div>

        <div className='form-section'>
          <h3 className='form-title'>Verify Passport Data</h3>
          <form onSubmit={handleSubmit}>
            <div className='form-grid'>
              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='passportNumber'>
                    <i className='fas fa-id-card'></i> Passport Number:
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.passportNumber)
                      toast.success('Copied : Passport Number!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='passportNumber'
                  name='passportNumber'
                  value={formData.passportNumber}
                  onChange={handleInputChange}
                />
              </div>
              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='surname'>
                    <i className='fas fa-id-card'></i> Surname:
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.surname)
                      toast.success('Copied : SurName!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='surname'
                  name='surname'
                  value={formData.surname}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='givenName'>
                    <i className='fas fa-id-card'></i> Given Name:
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.givenName)
                      toast.success('Copied : Given Name!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='givenName'
                  name='givenName'
                  value={formData.givenName}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='personalNo'>
                    <i className='fas fa-id-card'></i> Personal No:
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.personalNo)
                      toast.success('Copied : Personal No!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='personalNo'
                  name='personalNo'
                  value={formData.personalNo}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='dateOfBirth'>
                    <i className='fas fa-id-card'></i> Date of Birth :
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.dateOfBirth)
                      toast.success('Copied : Date of Birth!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='dateOfBirth'
                  name='dateOfBirth'
                  value={formData.dateOfBirth}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='sex'>
                    <i className='fas fa-id-card'></i> Sex:
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.sex)
                      toast.success('Copied : Sex Group!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='sex'
                  name='sex'
                  value={formData.sex}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='dateOfIssue'>
                    <i className='fas fa-id-card'></i> Date of Issue :
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.dateOfIssue)
                      toast.success('Copied : Date of Issue!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='dateOfIssue'
                  name='dateOfIssue'
                  value={formData.dateOfIssue}
                  onChange={handleInputChange}
                  className='calculated-field'
                  readOnly
                />
              </div>

              <div className='form-group'>
                <div className='flex'>
                  <label htmlFor='dateOfExpiry'>
                    <i className='fas fa-id-card'></i> Date of Expiry :
                  </label>
                  <span
                    className='copy'
                    onClick={() => {
                      navigator.clipboard.writeText(formData.dateOfExpiry)
                      toast.success('Copied : Date of Expiry!', { duration: 1000 })
                    }}
                    title='copy'
                  >
                    ❒
                  </span>
                </div>
                <input
                  type='text'
                  id='dateOfExpiry'
                  name='dateOfExpiry'
                  value={formData.dateOfExpiry}
                  onChange={handleInputChange}
                />
              </div>

              <div className='form-group'>
                <label htmlFor='passportValidity'>
                  <i className='fas fa-id-card'></i> Passport Validity :
                </label>
                <select
                  id='passportValidity'
                  name='passportValidity'
                  value={passportValidity}
                  onChange={handleValidityChange}
                >
                  <option value={5}>5 Years</option>
                  <option value={10}>10 Years</option>
                </select>
              </div>
            </div>

            <button type='submit' className='btn' disabled={isSubmitting}>
              <i className='fas fa-paper-plane'></i>
              {isSubmitting ? 'Submitting...' : 'Submit to Google Form'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}

export default App
