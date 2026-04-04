import React, { useState } from 'react';
import { Container, Form, Button, Row, Col, Alert, Spinner } from 'react-bootstrap';

function Nutrition() {
  const [formData, setFormData] = useState({
    weight_kg: '',
    height_cm: '',
    age: '',
    gender: 'male',
    activity_level: 'moderate',
    goal: 'maintenance',
  });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch('/api/nutrition/calculate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({
          weight_kg: parseFloat(formData.weight_kg),
          height_cm: parseFloat(formData.height_cm),
          age: parseInt(formData.age),
          gender: formData.gender,
          activity_level: formData.activity_level,
          goal: formData.goal,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || 'Calculation failed');
        return;
      }

      setResult(data);
    } catch (err) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Container className="nutrition-container">
      <h3 className="text-center mb-4" style={{ color: 'var(--accent)' }}>
        🍽️ Nutrition Calculator
      </h3>

      <div className="card-tren">
        <Form onSubmit={handleSubmit}>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Weight (kg)</Form.Label>
                <Form.Control
                  type="number"
                  name="weight_kg"
                  className="form-control-tren"
                  placeholder="80"
                  value={formData.weight_kg}
                  onChange={handleChange}
                  required
                  min="30"
                  max="300"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Height (cm)</Form.Label>
                <Form.Control
                  type="number"
                  name="height_cm"
                  className="form-control-tren"
                  placeholder="180"
                  value={formData.height_cm}
                  onChange={handleChange}
                  required
                  min="100"
                  max="250"
                />
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Age</Form.Label>
                <Form.Control
                  type="number"
                  name="age"
                  className="form-control-tren"
                  placeholder="25"
                  value={formData.age}
                  onChange={handleChange}
                  required
                  min="14"
                  max="100"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Gender</Form.Label>
                <Form.Select
                  name="gender"
                  className="form-select-tren"
                  value={formData.gender}
                  onChange={handleChange}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label>Activity Level</Form.Label>
            <Form.Select
              name="activity_level"
              className="form-select-tren"
              value={formData.activity_level}
              onChange={handleChange}
            >
              <option value="sedentary">Sedentary (office job, no exercise)</option>
              <option value="light">Light (1-3 days/week)</option>
              <option value="moderate">Moderate (3-5 days/week)</option>
              <option value="active">Active (6-7 days/week)</option>
              <option value="very_active">Very Active (athlete, 2x/day)</option>
            </Form.Select>
          </Form.Group>

          <Form.Group className="mb-4">
            <Form.Label>Goal</Form.Label>
            <Form.Select
              name="goal"
              className="form-select-tren"
              value={formData.goal}
              onChange={handleChange}
            >
              <option value="cut">Cut (fat loss)</option>
              <option value="maintenance">Maintenance (recomp)</option>
              <option value="bulk">Bulk (muscle gain)</option>
            </Form.Select>
          </Form.Group>

          <Button type="submit" className="btn-tren w-100" disabled={loading}>
            {loading ? <Spinner animation="border" size="sm" /> : 'Calculate Macros'}
          </Button>
        </Form>
      </div>

      {error && <Alert variant="danger" className="mt-3">{error}</Alert>}

      {result && (
        <div className="macro-results">
          <h4 className="text-center mb-3" style={{ color: 'var(--text-primary)' }}>
            Your Daily Targets
          </h4>

          <Row className="g-3 mb-3">
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">{result.bmr}</div>
                <div className="label">BMR (kcal)</div>
              </div>
            </Col>
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">{result.tdee}</div>
                <div className="label">TDEE (kcal)</div>
              </div>
            </Col>
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">{result.macros.protein}g</div>
                <div className="label">Protein</div>
              </div>
            </Col>
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">{result.macros.carbs}g</div>
                <div className="label">Carbs</div>
              </div>
            </Col>
          </Row>

          <Row className="g-3 mb-3">
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">{result.macros.fats}g</div>
                <div className="label">Fats</div>
              </div>
            </Col>
            <Col xs={6} md={3}>
              <div className="macro-card">
                <div className="value">
                  {result.macros.protein * 4 + result.macros.carbs * 4 + result.macros.fats * 9}
                </div>
                <div className="label">Total Calories</div>
              </div>
            </Col>
            <Col xs={12} md={6}>
              <div className="macro-card" style={{ textAlign: 'left' }}>
                <div className="label" style={{ fontWeight: 600 }}>Goal:</div>
                <div style={{ color: 'var(--accent)', fontWeight: 700, textTransform: 'capitalize' }}>
                  {result.goal}
                </div>
                <div className="label mt-2" style={{ fontSize: '0.8rem' }}>
                  💡 {result.message}
                </div>
              </div>
            </Col>
          </Row>

          <div className="card-tren mt-3">
            <h6 style={{ color: 'var(--accent)' }}>📋 Meal Timing Tips</h6>
            <ul style={{ color: 'var(--text-secondary)', paddingLeft: '1.2rem' }}>
              <li>Spread protein across 4-5 meals ({Math.round(result.macros.protein / 4)}-{Math.round(result.macros.protein / 5)}g per meal)</li>
              <li>Eat carbs 2-3 hours before training for energy</li>
              <li>Don't neglect fats — they're essential for hormone production</li>
              <li>Hit your daily total first, timing is secondary</li>
            </ul>
          </div>
        </div>
      )}
    </Container>
  );
}

export default Nutrition;
